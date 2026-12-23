const express = require('express');
const line = require('@line/bot-sdk');
require('dotenv').config();

const app = express();

const config = {
  channelAccessToken: process.env.CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.CHANNEL_SECRET,
};

const client = new line.messagingApi.MessagingApiClient({
  channelAccessToken: config.channelAccessToken
});

// เก็บข้อมูลรายการชั่วคราวในหน่วยความจำ (ก่อนเชื่อมต่อ Database จริง)
let transactions = [];
let nextId = 1;
// เก็บสถานะว่า User คนไหนกำลังกด "แก้ไข" รายการ ID ไหนอยู่
const editingState = {};

// 1. ลองเช็คว่า Server ตื่นอยู่ไหม (เข้าทาง Browser ได้เลย)
app.get('/', (req, res) => {
  res.send('Server is Online! ✅');
});

// 2. Route สำหรับ Webhook
app.post('/webhook', line.middleware(config), (req, res) => {
  console.log("-----------------------");
  console.log("📩 มี Request เข้ามาที่ Webhook!");
  console.log("Events:", JSON.stringify(req.body.events));

  if (req.body.events.length === 0) {
    console.log("⚠️ เจอ Webhook Verify (ไม่มี Event)");
    return res.status(200).send('OK');
  }

  Promise.all(req.body.events.map(handleEvent))
    .then(() => res.status(200).send('OK'))
    .catch((err) => {
      console.error("❌ Error ใน Handler:", err);
      res.status(500).end();
    });
});

// ฟังก์ชันช่วยแยกประเภทว่าเป็น รายรับ (income) หรือ รายจ่าย (expense)
function detectTransactionType(itemName) {
  const name = itemName.toLowerCase();
  if (/^\+|เงินเดือน|รายรับ|ได้เงิน|โอนเข้า|โบนัส|ค่าขนม|ขายของ|รับเงิน|ปันผล|ดอกเบี้ย/.test(name)) {
    return 'income';
  }
  return 'expense';
}

// ฟังก์ชันช่วยเดาหมวดหมู่จากชื่อรายการ
function guessCategory(itemName, type) {
  if (type === 'income') {
    if (/เงินเดือน|โบนัส/.test(itemName)) return '💼 เงินเดือน & โบนัส';
    return '💵 รายรับ';
  }

  const name = itemName.toLowerCase();
  if (/ข้าว|น้ำ|กาแฟ|ชา|ก๋วยเตี๋ยว|ขนม|อาหาร|หมูกระทะ|ชาบู|กิน/.test(name)) {
    return '🍔 อาหาร & เครื่องดื่ม';
  }
  if (/รถ|น้ำมัน|bts|mrt|แกร็บ|grab|แท็กซี่|เดินทาง|ทางด่วน/.test(name)) {
    return '🚗 การเดินทาง';
  }
  if (/เสื้อ|กางเกง|รองเท้า|ช้อป|ของใช้|สบู่|แชมพู/.test(name)) {
    return '🛍️ ช้อปปิ้ง & ของใช้';
  }
  if (/ค่าไฟ|ค่าน้ำ|ค่าเน็ต|ค่าห้อง|ค่าเช่า|บิล/.test(name)) {
    return '🏠 บิล & ที่อยู่อาศัย';
  }
  return '📌 ทั่วไป';
}

// ฟังก์ชันแยกข้อความรูปแบบ "ชื่อรายการ ตัวเลข" เช่น "ค่าข้าว 20" หรือ "กาแฟ 55 บาท"
function parseExpenseText(text) {
  const cleaned = text.trim().replace(/\s*บาท$/, '');
  const match = cleaned.match(/^(.+?)\s+(\d+(?:\.\d+)?)$/);
  if (!match) return null;

  return {
    name: match[1].trim(),
    amount: parseFloat(match[2])
  };
}

// ฟังก์ชันช่วยจัดรูปแบบสีและตัวเลขของยอดเงิน (รายรับ = สีเขียว, รายจ่าย = สีแดง)
function getAmountDisplay(item) {
  const isIncome = item.type === 'income';
  return {
    color: isIncome ? '#10B981' : '#EF4444',
    text: `${isIncome ? '+' : '-'}${item.amount.toLocaleString()} บาท`
  };
}

// ฟังก์ชันสร้างโครงสร้าง Bubble (การ์ด 1 ใบ)
function createExpenseBubble(item, isEdited = false) {
  const amountDisplay = getAmountDisplay(item);

  return {
    type: 'bubble',
    size: 'kilo',
    header: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: isEdited ? '#F59E0B' : '#10B981',
      paddingAll: '14px',
      contents: [
        {
          type: 'text',
          text: isEdited ? '✏️ แก้ไขรายการสำเร็จ' : '✅ บันทึกรายการสำเร็จ',
          color: '#FFFFFF',
          weight: 'bold',
          size: 'md'
        }
      ]
    },
    body: {
      type: 'box',
      layout: 'vertical',
      spacing: 'md',
      contents: [
        {
          type: 'box',
          layout: 'baseline',
          contents: [
            { type: 'text', text: 'รายการ', color: '#8C8C8C', size: 'sm', flex: 2 },
            { type: 'text', text: item.name, weight: 'bold', size: 'md', color: '#111111', flex: 4, wrap: true }
          ]
        },
        {
          type: 'box',
          layout: 'baseline',
          contents: [
            { type: 'text', text: 'ยอดเงิน', color: '#8C8C8C', size: 'sm', flex: 2 },
            { type: 'text', text: amountDisplay.text, weight: 'bold', size: 'lg', color: amountDisplay.color, flex: 4 }
          ]
        },
        {
          type: 'box',
          layout: 'baseline',
          contents: [
            { type: 'text', text: 'หมวดหมู่', color: '#8C8C8C', size: 'sm', flex: 2 },
            { type: 'text', text: item.category, size: 'sm', color: '#333333', flex: 4, wrap: true }
          ]
        }
      ]
    },
    footer: {
      type: 'box',
      layout: 'horizontal',
      spacing: 'sm',
      contents: [
        {
          type: 'button',
          style: 'secondary',
          height: 'sm',
          action: {
            type: 'postback',
            label: '✏️ แก้ไข',
            data: `action=edit&id=${item.id}`
          }
        },
        {
          type: 'button',
          style: 'primary',
          color: '#EF4444',
          height: 'sm',
          action: {
            type: 'postback',
            label: '🗑️ ลบรายการ',
            data: `action=delete&id=${item.id}`
          }
        }
      ]
    }
  };
}

// ฟังก์ชันสร้างโครงสร้าง Bubble แบบหลายรายการ (เรียงเป็น List ลงมาใน 1 การ์ด)
function createMultiExpenseBubble(items) {
  const netTotal = items.reduce((sum, item) => sum + (item.type === 'income' ? item.amount : -item.amount), 0);
  const itemRows = [];

  items.forEach((item, index) => {
    if (index > 0) {
      itemRows.push({ type: 'separator', margin: 'md' });
    }

    const amountDisplay = getAmountDisplay(item);

    itemRows.push({
      type: 'box',
      layout: 'vertical',
      spacing: 'xs',
      margin: index > 0 ? 'md' : 'none',
      contents: [
        {
          type: 'box',
          layout: 'horizontal',
          contents: [
            { type: 'text', text: `${index + 1}. ${item.name}`, weight: 'bold', size: 'md', color: '#111111', flex: 3, wrap: true },
            { type: 'text', text: amountDisplay.text, weight: 'bold', size: 'md', color: amountDisplay.color, align: 'end', flex: 2 }
          ]
        },
        {
          type: 'text',
          text: item.category,
          size: 'xs',
          color: '#8C8C8C',
          wrap: true
        },
        {
          type: 'box',
          layout: 'horizontal',
          spacing: 'sm',
          margin: 'xs',
          contents: [
            {
              type: 'button',
              style: 'secondary',
              height: 'sm',
              flex: 1,
              action: {
                type: 'postback',
                label: '✏️ แก้ไข',
                data: `action=edit&id=${item.id}`
              }
            },
            {
              type: 'button',
              style: 'primary',
              color: '#EF4444',
              height: 'sm',
              flex: 1,
              action: {
                type: 'postback',
                label: '🗑️ ลบ',
                data: `action=delete&id=${item.id}`
              }
            }
          ]
        }
      ]
    });
  });

  return {
    type: 'bubble',
    size: 'mega',
    header: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: '#10B981',
      paddingAll: '14px',
      contents: [
        {
          type: 'text',
          text: `✅ บันทึกสำเร็จ ${items.length} รายการ`,
          color: '#FFFFFF',
          weight: 'bold',
          size: 'md'
        }
      ]
    },
    body: {
      type: 'box',
      layout: 'vertical',
      spacing: 'sm',
      contents: itemRows
    },
    footer: {
      type: 'box',
      layout: 'horizontal',
      backgroundColor: '#F3F4F6',
      paddingAll: '14px',
      contents: [
        { type: 'text', text: 'ยอดสุทธิ', weight: 'bold', size: 'md', color: '#374151', flex: 1 },
        {
          type: 'text',
          text: `${netTotal >= 0 ? '+' : ''}${netTotal.toLocaleString()} บาท`,
          weight: 'bold',
          size: 'lg',
          color: netTotal >= 0 ? '#10B981' : '#EF4444',
          align: 'end',
          flex: 1
        }
      ]
    }
  };
}

// ฟังก์ชันสร้าง Flex Message (1 รายการ = การ์ดเดี่ยว, หลายรายการ = การ์ด List แนวตั้ง)
function createExpenseFlex(items, isEdited = false) {
  const itemList = Array.isArray(items) ? items : [items];

  if (itemList.length === 1) {
    const item = itemList[0];
    return {
      type: 'flex',
      altText: `${isEdited ? 'แก้ไข' : 'บันทึก'} ${item.name} ${item.amount} บาท`,
      contents: createExpenseBubble(item, isEdited)
    };
  }

  return {
    type: 'flex',
    altText: `บันทึกทั้งหมด ${itemList.length} รายการ`,
    contents: createMultiExpenseBubble(itemList)
  };
}

async function handleEvent(event) {
  const userId = event.source.userId;

  // กรณีที่ 1: ผู้ใช้กดปุ่ม Postback (ปุ่ม แก้ไข / ลบรายการ ใน Flex Message)
  if (event.type === 'postback') {
    const params = new URLSearchParams(event.postback.data);
    const action = params.get('action');
    const id = parseInt(params.get('id'), 10);

    if (action === 'delete') {
      const index = transactions.findIndex(t => t.id === id && t.userId === userId);
      if (index === -1) {
        return client.replyMessage({
          replyToken: event.replyToken,
          messages: [{ type: 'text', text: '⚠️ ไม่พบรายการนี้ หรือรายการถูกลบไปแล้วครับ' }]
        });
      }

      const deleted = transactions.splice(index, 1)[0];
      return client.replyMessage({
        replyToken: event.replyToken,
        messages: [{ type: 'text', text: `🗑️ ลบรายการ "${deleted.name} (${deleted.amount} บาท)" เรียบร้อยแล้วครับ` }]
      });
    }

    if (action === 'edit') {
      const item = transactions.find(t => t.id === id && t.userId === userId);
      if (!item) {
        return client.replyMessage({
          replyToken: event.replyToken,
          messages: [{ type: 'text', text: '⚠️ ไม่พบรายการที่ต้องการแก้ไขครับ' }]
        });
      }

      editingState[userId] = id;
      return client.replyMessage({
        replyToken: event.replyToken,
        messages: [{
          type: 'text',
          text: `✏️ กำลังแก้ไขรายการ "${item.name} (${item.amount} บาท)"\n\nพิมพ์รายการและยอดเงินใหม่ได้เลยครับ (เช่น: ค่าข้าว 35)`
        }]
      });
    }

    return null;
  }

  // กรณีที่ 2: ผู้ใช้ส่งข้อความตัวอักษร
  if (event.type !== 'message' || event.message.type !== 'text') {
    return null;
  }

  const userText = event.message.text.trim();
  console.log(`💬 ได้รับข้อความ: ${userText} จาก User: ${userId}`);

  // 2.1 แยกข้อความทีละบรรทัด รองรับทั้งส่ง 1 รายการ และหลายรายการพร้อมกัน
  const lines = userText.split('\n').map(l => l.trim()).filter(Boolean);
  const parsedItems = lines.map(parseExpenseText).filter(Boolean);

  if (parsedItems.length > 0) {
    // ถ้า User กำลังอยู่ในโหมดแก้ไขรายการเดิม (แก้ไขเฉพาะรายการแรกที่ส่งมา)
    if (editingState[userId]) {
      const editId = editingState[userId];
      delete editingState[userId];

      const existingItem = transactions.find(t => t.id === editId && t.userId === userId);
      if (existingItem) {
        const type = detectTransactionType(parsedItems[0].name);
        existingItem.name = parsedItems[0].name;
        existingItem.amount = parsedItems[0].amount;
        existingItem.type = type;
        existingItem.category = guessCategory(parsedItems[0].name, type);

        return client.replyMessage({
          replyToken: event.replyToken,
          messages: [createExpenseFlex(existingItem, true)]
        });
      }
    }

    // สร้างรายการใหม่ทั้งหมดที่แยกได้
    const createdItems = parsedItems.map(parsed => {
      const type = detectTransactionType(parsed.name);
      const newItem = {
        id: nextId++,
        userId,
        name: parsed.name,
        amount: parsed.amount,
        type,
        category: guessCategory(parsed.name, type)
      };
      transactions.push(newItem);
      return newItem;
    });

    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [createExpenseFlex(createdItems, false)]
    });
  }

  // ถ้าพิมพ์ไม่ตรงรูปแบบขณะกำลังแก้ไข ให้ยกเลิกโหมดแก้ไข
  if (editingState[userId]) {
    delete editingState[userId];
  }

  // 2.2 คำสั่งดูยอดเงิน (แสดงรายการทั้งหมด + ยอดรับ/จ่าย/คงเหลือ)
  if (userText === 'ดูยอดเงิน') {
    const userItems = transactions.filter(t => t.userId === userId);
    if (userItems.length === 0) {
      return client.replyMessage({
        replyToken: event.replyToken,
        messages: [{ type: 'text', text: '💰 ยังไม่มีรายการบันทึกครับ ลองพิมพ์เช่น "ค่าข้าว 20" หรือ "เงินเดือน 15000" ดูนะครับ' }]
      });
    }

    const totalIncome = userItems.filter(i => i.type === 'income').reduce((sum, i) => sum + i.amount, 0);
    const totalExpense = userItems.filter(i => i.type === 'expense').reduce((sum, i) => sum + i.amount, 0);
    const net = totalIncome - totalExpense;

    const listText = userItems
      .map((item, idx) => {
        const sign = item.type === 'income' ? '+' : '-';
        return `${idx + 1}. ${item.name}: ${sign}${item.amount.toLocaleString()} บาท (${item.category})`;
      })
      .join('\n');

    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [{
        type: 'text',
        text: `📊 สรุปรายการของคุณ (${userItems.length} รายการ):\n\n${listText}\n\n💵 รายรับรวม: +${totalIncome.toLocaleString()} บาท\n💸 รายจ่ายรวม: -${totalExpense.toLocaleString()} บาท\n💰 คงเหลือสุทธิ: ${net.toLocaleString()} บาท`
      }]
    });
  }

  // 2.3 คำสั่งเป้าหมาย
  if (userText === 'เป้าหมาย') {
    return client.replyMessage({
      replyToken: event.replyToken,
      messages: [{
        type: 'text',
        text: '🎯 เป้าหมายของคุณตอนนี้ยังไม่มีข้อมูลครับ ลองบันทึกรายการใช้จ่ายก่อนได้เลย!'
      }]
    });
  }

  // 2.4 ข้อความอื่นๆ ทั่วไป -> ตอบกลับเป็นข้อความแนะนำ + Quick Reply
  return client.replyMessage({
    replyToken: event.replyToken,
    messages: [{
      type: 'text',
      text: 'คุณสามารถพิมพ์บันทึกรายจ่ายได้ทันทีเลยครับ เช่น "ค่าข้าว 20" หรือเลือกเมนูด้านล่าง 👇',
      quickReply: {
        items: [
          {
            type: 'action',
            action: { type: 'message', label: '💰 ดูยอดเงิน', text: 'ดูยอดเงิน' }
          },
          {
            type: 'action',
            action: { type: 'message', label: '🎯 เป้าหมาย', text: 'เป้าหมาย' }
          }
        ]
      }
    }]
  });
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
