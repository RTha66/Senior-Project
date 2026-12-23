const { messagingApi } = require('@line/bot-sdk');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const client = new messagingApi.MessagingApiClient({
  channelAccessToken: process.env.CHANNEL_ACCESS_TOKEN
});
const blobClient = new messagingApi.MessagingApiBlobClient({
  channelAccessToken: process.env.CHANNEL_ACCESS_TOKEN
});

async function setupCustomRichMenu() {
  try {
    // 1. โครงสร้างและพิกัดของ Rich Menu (ขนาดรวม 2500 x 1686 พิกเซล)
    const richMenuObject = {
      size: { width: 2500, height: 1686 },
      selected: true,
      name: 'Custom Rich Menu 5 Buttons',
      chatBarText: 'เมนูหลัก',
      areas: [
        {
          // 🔘 ช่อง 1+2 (บนซ้าย - ปุ่มยาวกิน 2 ช่อง)
          bounds: { x: 0, y: 0, width: 1667, height: 843 },
          action: {
            type: 'message',
            text: 'ดูภาพรวมการเงิน'
          }
        },
        {
          // 🔘 ช่อง 3 (บนขวา)
          bounds: { x: 1667, y: 0, width: 833, height: 843 },
          action: {
            type: 'message',
            text: 'เป้าหมายออมเงิน'
          }
        },
        {
          // 🔘 ช่อง 4 (ล่างซ้าย)
          bounds: { x: 0, y: 843, width: 833, height: 843 },
          action: {
            type: 'message',
            text: 'บันทึกรายรับ'
          }
        },
        {
          // 🔘 ช่อง 5 (ล่างกลาง)
          bounds: { x: 833, y: 843, width: 834, height: 843 },
          action: {
            type: 'message',
            text: 'บันทึกรายจ่าย'
          }
        },
        {
          // 🔘 ช่อง 6 (ล่างขวา)
          bounds: { x: 1667, y: 843, width: 833, height: 843 },
          action: {
            type: 'message',
            text: 'สรุปประจำเดือน'
          }
        }
      ]
    };

    console.log('⏳ 1. กำลังสร้างโครงสร้าง Rich Menu ในระบบ LINE...');
    const res = await client.createRichMenu(richMenuObject);
    const richMenuId = res.richMenuId;
    console.log(`✅ สร้างโครงสร้างสำเร็จ! RichMenu ID: ${richMenuId}`);

    // 2. อัปโหลดรูปภาพ (ต้องมีไฟล์ richmenu.png อยู่ในโฟลเดอร์ backend)
    const imagePath = path.join(__dirname, 'richmenu.png');
    if (!fs.existsSync(imagePath)) {
      console.warn('⚠️ ไม่พบไฟล์ richmenu.png ในโฟลเดอร์ backend กรุณานำรูปภาพที่ออกแบบมาวางไว้ที่ backend/richmenu.png แล้วรันใหม่อีกครั้ง');
      return;
    }

    console.log('⏳ 2. กำลังอัปโหลดรูปภาพ richmenu.png...');
    const imageBuffer = fs.readFileSync(imagePath);
    await blobClient.setRichMenuImage(richMenuId, new Blob([imageBuffer], { type: 'image/png' }));
    console.log('✅ อัปโหลดรูปภาพสำเร็จ!');

    // 3. ตั้งให้เมนูนี้เป็น Default ให้ทุกคนเห็นทันที
    console.log('⏳ 3. กำลังตั้งค่าเป็น Default Rich Menu...');
    await client.setDefaultRichMenu(richMenuId);
    console.log('🎉 ตั้งค่าสำเร็จเรียบร้อย! ลองเปิดดูในแอป LINE ได้เลยครับ');

  } catch (error) {
    console.error('❌ เกิดข้อผิดพลาด:', error?.response?.data || error);
  }
}

setupCustomRichMenu();
