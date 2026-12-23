import React, { useMemo, useEffect } from "react";
import { IconMinus, IconPlus } from "@tabler/icons-react";

//จุดศุนย์กลางของวงกลม
const CX = 160;
const CY = 145;
//รัศมีวงนอกและวงใน
const R_OUT = 112;
const R_IN = 70;
// ช่องว่างระหว่างชิ้น
const GAP = 0.045;
//รัศมีของมุมโค้งแต่ละส่วน
const CORNER_R = 9.5;

const THEME = {
    fix: { ring: "var(--color-hotpink)" },
    spend: { ring: "var(--color-bluee)" },
    save: { ring: "var(--color-violet)" },
}

const clamp = (v, low, hi) => Math.min(hi, Math.max(low, v));
const bath = (n) => '฿' + Math.round(n).toLocaleString("en-US");

// ฟังกชันวาดชิ้นโดนัทที่มีความโค้งมน
function createSmootRoundedSector (cx, cy, rIn, rOut, a1, a2, cornerR = 9.5) {
    // ความกว้างของมุมของแต่ละชิ้น ถ้าแคบมาก <= 0.005 ให้คือค่า "" เพื่อไม่ต้อวาด
    const span = a2 - a1;
    if (span <= 0.005) return "";

    //คำนวณรัศมรโค้งมนของมุมสูงสุดที่เป็นไปได้ เพื่อให้มุมไม่เกินไปจากขอบ
    const maxR = Math.min((rOut - rIn) / 2.1, (span * rIn) / 2.1);
    const cr = Math.max(1, Math.min(cornerR, maxR));
    //แปลงระยะความโค้ง cr ให้เป็นมุม (เรเดียน) บนเสน้รอบวงนอกและวงใน (มุม = ค.ยาวส่วนโค้ง / รัศมี)
    const dOut = cr / rOut;
    const dIn = cr / rIn;
    
    // v1 ถึง v4 คือจุดมุมแหลมทั้ง 4 ของชิ้นส่วนโดนัทก่อนทำให้มน ใช้สูตรแปลงพิกัดเชิงขั้ว (x = cx + r * cos(a), y = cy + r * sin(a))
    const v1 = { x: cx + rOut * Math.cos(a1), y: cy + rOut * Math.sin(a1) };
    const v2 = { x: cx + rOut * Math.cos(a2), y: cy + rOut * Math.sin(a2) };
    const v3 = { x: cx + rIn * Math.cos(a2), y: cy + rIn * Math.sin(a2) };
    const v4 = { x: cx + rIn * Math.cos(a1), y: cy + rIn * Math.sin(a1) };
    
    //จุดเริ่มต้นและสิ้นสุดของส่วนโค้งมนตรงมุมทั้ง 4 (Rad = จุดบนเส้นตรงด้านข้าง Arc = จุดบนเส้นรอบวง) เพื่อใช้สร้างเส้นโค้ง Bézier
    const t1Rad = { x: cx + (rOut - cr) * Math.cos(a1), y: cy + (rOut - cr) * Math.sin(a1) };
    const t1Arc = { x: cx + rOut * Math.cos(a1 + dOut), y: cy + rOut * Math.sin(a1 + dOut) };

    const t2Arc = { x: cx + rOut * Math.cos(a2 - dOut), y: cy + rOut * Math.sin(a2 - dOut) };
    const t2Rad = { x: cx + (rOut - cr) * Math.cos(a2), y: cy + (rOut - cr) * Math.sin(a2) };

    const t3Rad = { x: cx + (rIn + cr) * Math.cos(a2), y: cy + (rIn + cr) * Math.sin(a2) };
    const t3Arc = { x: cx + rIn * Math.cos(a2 - dIn), y: cy + rIn * Math.sin(a2 - dIn) };

    const t4Arc = { x: cx + rIn * Math.cos(a1 + dIn), y: cy + rIn * Math.sin(a1 + dIn) };
    const t4Rad = { x: cx + (rIn + cr) * Math.cos(a1), y: cy + (rIn + cr) * Math.sin(a1) };

    // Flag บอก Svg ว่าส่วนโค้งวงกลม (A) ยาวเกินครึ่งวงกลม ( π เรเดียน = 180°) หรือไม่ (1 = เกิน, 0 = ไม่เกิน)
    const largeOut = a2 -a1 -2 * dOut > Math.PI ? 1 : 0;
    const largeIn = a2 -a1 -2 * dIn > Math.PI ? 1 : 0;

    //ต่อ Path Svg เข้าด้วยกัน
    // M คือย้ายจุดเร่ิมไปที่ t1Rad
    // Q คือวาดโค้งมนมุมที่ 1 ถึง 4 โดยใช้ V1 ถึง V4 เป็นจุดดึง
    // A คือวาดเส้นโค้งวงนอก ตามเข็มคือ 1 และวงใน ทวนเข็มคือ 0
    // L คือลากเส้นตรงเชื่อมจากขอบนอกเข้าขอบใน เส้นตรงตรงส่วนโค้ง t2Rad กับ t3Rad
    // Z คือปิดเส้นกลับมาจุดเริ่มต้น คือลกเส้นตรง t4Rad มายัง t1Rad
    return [
        `M ${t1Rad.x.toFixed(2)} ${t1Rad.y.toFixed(2)}`,
        `Q ${v1.x.toFixed(2)} ${v1.y.toFixed(2)} ${t1Arc.x.toFixed(2)} ${t1Arc.y.toFixed(2)}`,
        `A ${rOut} ${rOut} 0 ${largeOut} 1 ${t2Arc.x.toFixed(2)} ${t2Arc.y.toFixed(2)}`,
        `Q ${v2.x.toFixed(2)} ${v2.y.toFixed(2)} ${t2Rad.x.toFixed(2)} ${t2Rad.y.toFixed(2)}`,
        `L ${t3Rad.x.toFixed(2)} ${t3Rad.y.toFixed(2)}`,
        `Q ${v3.x.toFixed(2)} ${v3.y.toFixed(2)} ${t3Arc.x.toFixed(2)} ${t3Arc.y.toFixed(2)}`,
        `A ${rIn} ${rIn} 0 ${largeIn} 0 ${t4Arc.x.toFixed(2)} ${t4Arc.y.toFixed(2)}`,
        `Q ${v4.x.toFixed(2)} ${v4.y.toFixed(2)} ${t4Rad.x.toFixed(2)} ${t4Rad.y.toFixed(2)}`,
        "Z",
    ].join(" ");
}

export default function BudgetQuestion({
    incomeItems = [],
    expenseItems = [],
    spendPct,
    onSpendChange,
    savingAmount,
    onSavingChange,
}) {
    //ดึงค่ารายได้รวมออกมาโดยจะเก็บไว้ใน useMemo โดยจะดึงในส่วนของ Check ว่าอันไหนติ๊กบ้าง แล้วก็นำผลรวมมาบวกกัน
    const totalIncome = useMemo(() => {
        return incomeItems
        .filter((item) => item.checked)
        .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    }, [incomeItems]);

    //อันนี้ก็คล้ายๆกันจะเอาในส่วนของค่าใช้จ่ายรวมมาดึงในส่วนของที่ติ๊กเลือกมา แล้วก็เอามารวมกันเพื่อให้ได้ผลรวม
    const fixCost = useMemo(() => {
        return expenseItems
        .filter((item) => item.checked)
        .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    }, [expenseItems])

    //สามารถใช้ได้ หมายถึงยังไม่ลบเงินออม จะเอามาคิดในส่วนของเงิน saving กับในส่วนของเงิน ออม สองอย่างรวมกันจะเท่ากับส่วนนี้
    const available = Math.max(0, totalIncome - fixCost);
    const defaultSaving = clamp(Math.round(totalIncome * 0.2), 0, available);
    const saving = savingAmount === null || savingAmount === undefined ? defaultSaving : clamp(savingAmount, 0, available);

    useEffect(() => {
        if(savingAmount === null || savingAmount === undefined) {
            onSavingChange?.(defaultSaving);
        } else if (savingAmount > available) {
            onSavingChange?.(available);
        }
        if (onSpendChange && totalIncome > 0) {
            onSpendChange(Math.round(((available - saving) / totalIncome) * 100));
        }
    }, [totalIncome, available]);

    //เงืนที่สามารถใช้จ่ายได้ โดยจะเอาเงินที่สามารถใช้ได่ - เงินออม
    const spend = Math.max(0, available - saving);

    const STEP = available >= 1000 ? 500 : 100;
    // nextVal คือจำนวนเงินออมที่ผู้ใช้กรอกเพิ่มเข้ามา
    const updateSaving = (nextVal) => {
        // เงินออมที่ผู้ใช้เลือก
        const clamped = clamp(Math.round(nextVal), 0, available);
        // เช็คว่า onSavingChamnge มีฟังก์ชันนี้ไหม ถ้ามีให้ทำการเอาค่า clamped เข้าไปใน function
        onSavingChange?.(clamped);
        // การคำนวณเปอร์เซ็นเงินที่เหลือสำหรับใช้จ่าย คือเงินที่สามารถใช้จ่ายได้คิดเป็นกี่ % ของรายได้ทั้งหมด โดยจะเอาเงินที่สามารถใช้ได้มาลบกับเงินออมที่เค้าเลือก
        // สูตร เงินที่สามารถใช้ได้ - เงินออมที่ผู้ใช้เลือก / รายได้ทั้งหมด  * 100
        if (onSpendChange && totalIncome > 0) {
            onSpendChange(Math.round(((available - clamped) / totalIncome) * 100));
        }
    }

    // ลบตัวอัษรอื่นที่ไม่ใช่ตัวเลขด้วย Regex /[^0-9]/g ตัดลูกน้ำออก แล้วค่อยส่งค่าไปที่ update กัน Error
    const handleInputChange = (e) => {
        const rawDigits = e.target.value.replace(/[^0-9]/g, "");
        updateSaving(rawDigits === "" ? 0 : Number(rawDigits));
    }

    // คำนวณ segments และ bg Track ตรงชิ้นส่วนโดนัทแต่ละชิ้น
    const segments = useMemo(() => {
        if (totalIncome <= 0) return [];
        const raw = [
            { key: "fix", value: fixCost, color: THEME.fix.ring },
            { key: "save", value: saving, color: THEME.save.ring },
            { key: "spend", value: spend, color: THEME.spend.ring },
        ].filter((s) => s.value > 0);
        // กรองข้อมูลของ raw โดยเลือก Value ที่มาค่ามากกว่า 0 ถ้าผลรวมออกเป็น 0 ให้ใส่ค่า 1 ป้องกันการหารด้วย 0
        const total = raw.reduce((acc, item) => acc + item.value, 0) || 1;
        // กำหนดจุดเริ่มต้นของบกราฟว่าจะต้องวาดตรงไหน -π/2 = มุม -90 คือจะอยู่ด้านบน
        let currentAngle = -Math.PI / 2;
    
        return raw.map((seg) => {
            // คำนวณมุมของแต่ละส่วน โดยดูว่าแต่ละชิ้นมีมุมกี่เรเดียน โดยใช้สูตร มุม = (จำนวนเงิน/เงินรวม)*360 (2พายเท่ากับ 360 องศา)
            const fullAngle = (seg.value / total) * 2 * Math.PI;
            // คำนวณช่องว่างระหว่างชิ้น ถ้าเกิดว่าในนั้นมีชิ้นของรายการอันเดียว ก็จะให้เป็น 0 เพราะว่ามีแค่อันเดียว แต่ว่าถ้าเกิดว่ามีกกว่าให้เลือกค่าที่มีค่าน้อยกว่ากันโดยมี GAP ขนาดที่กำหนดและ fullAngle * 0.35 = 35% ของมุมเต็มของส่วนกราฟ
            const effectiveGap = raw.length === 1 ? 0 : Math.min(GAP, fullAngle * 0.35);
            //  a1 = มุมเริ่มต้น  a2 = มุมสิ้นสุด
            const a1 = currentAngle + effectiveGap / 2;
            const a2 = currentAngle + fullAngle - effectiveGap / 2 ;
            // วาดชิ้นถัดไปให้เริ่มต่อจากเดิม จะได้ต่อกัน
            currentAngle += fullAngle;

            return {
                ...seg, path: createSmootRoundedSector(CX, CY, R_IN, R_OUT, a1, a2, CORNER_R),
            };
        });
    }, [totalIncome, fixCost, saving, spend]);
    // แสดงสีเทา -90 ถึง 270 ถ้ารายได้เป็น 0
    const bgTrack = createSmootRoundedSector(CX, CY, R_IN, R_OUT, -Math.PI /2, 1.5* Math.PI - 0.006, CORNER_R);
    
    return (
        <div className="mx-auto h-full w-full max-w-md px-1 select-none">
            {/* grid-rows-[auto_minmax(7rem,1fr)_auto] โดยจะแบ่ง grid แบ่งออกเป็น 3 ช่อง ช่องแรกให้มีความสูงตาจน.บรรทัก (auto) ช่องที่สอง minmax(rem,1fr) ยืดตามพนท.ที่เหลือและมีพื้นที่ขั้นต่ำ 7rem ช่องที่สาม auto */}
            <div className="grid h-full grid-rows-[auto_minmax(7rem,1fr)_auto] gap-2">
                <h1 className="text-h4 font-medium text-blackk text-center leading-snug">
                    มาลองแบ่งสัดส่วนเงินในแต่ละเดือนกันเถอะ
                </h1>
                {/* กราฟโดนัททึ */}
                <div className="flex min-h-0 items-center justify-center">
                    <svg viewBox="44 29 232 232" className="h-full max-h-[220px] w-full max-w-[220px] drop-shadow-xs overflow-visible">
                        {segments.length === 0 && (
                            <path d={bgTrack} fill='#E9ECEF'/>
                        )}
                        {segments.map((seg) =>
                            seg.path && (<path key={seg.key} d={seg.path} fill={seg.color} />)
                        )}
                        {/* ข้อความรายได้รวมที่อยู่กลางโดนัททึ */}
                        <g className="pointer-events-none select-none">
                            <text x={CX} y={CY - 8} textAnchor="middle" className="fill-gray-600 text-[12px] font-medium">รายได้ทั้งหมด</text>
                            <text x={CX} y={CY + 16} textAnchor="middle" className="fill-gray-600 text-[18px] font-bold">{bath(totalIncome)}</text>
                        </g>
                    </svg>
                </div>
                {/* ส่วนตรงดาน้ล่างเอาไว้ปรับในส่่วนของเงินออม */}
                <div className="flex flex-col gap-2 pb-1">
                    {/* ช่องกรอก + ปรับตัวเลขการออม */}
                    <div className="flex flex-col items-center gap-2 rounded-2xl bg-[#F5F2FF] px-3 py-2.5">
                        <span className="text-sm font-semibold text-blackk">อยากเก็บเงินเดือนละ</span>
                        <div className="flex w-full items-center justify-center gap-2">
                            {/* ปุ่มลบจนนวนเงิน */}
                            <button type="button" onClick={() => updateSaving(saving - STEP)} disabled={saving <= 0}
                                className="w-10 h-10 rounded-full bg-[#E6DFFF] text-[#4C3D8F] flex items-center justify-center shrink-0 transition-opacity active:scale-95 disabled:opacity-40 cursor-pointer"><IconMinus size={20} stroke={2.5} /></button>
                            {/* ตรงกลางที่แสดงจำนวนเงินแต่ก็สามารถกรอกได้ */}
                            <div className="flex h-11 min-w-0 max-w-[270px] flex-1 items-center justify-center gap-1 rounded-xl border-[1.5px] border-[#C5BAFF] bg-white px-2">
                                <input type="text" inputMode="numeric"
                                    value={saving.toLocaleString("en-US")}
                                    onChange={handleInputChange}
                                    disabled={available <= 0}
                                    className="w-full min-w-0 text-center text-xl font-bold text-[#5A489C] bg-transparent outline-none"/>
                                <span className="shrink-0 text-xl font-bold text-[#5A489C]">฿</span>
                            </div>
                            {/* ปุ่มเพิ่มจำนวนเงิน */}
                            <button type="button" onClick={() => updateSaving(saving + STEP)} disabled={saving >= available}
                                className="w-10 h-10 rounded-full bg-[#C5BAFF] text-[#4C3D8F] flex items-center justify-center shrink-0 transition-opacity active:scale-95 disabled:opacity-40 cursor-pointer"><IconPlus size={20} stroke={2.5} /></button>
                        </div>
                    </div>
                    <dl className="grid grid-cols-2 gap-2 text-center text-blackk">
                        <div className="min-w-0 rounded-2xl bg-[#EFF7FF] px-2 py-2">
                            <dt className="text-sm font-medium">ใช้จ่ายได้</dt>
                            <dd className="mt-0.5 text-[clamp(1rem,5vw,1.375rem)] font-bold leading-tight [overflow-wrap:anywhere]">{bath(spend)}</dd>
                        </div>
                        <div className="min-w-0 rounded-2xl bg-[#FDF0F4] px-2 py-2">
                            <dt className="text-sm font-medium">รายจ่ายประจำ</dt>
                            <dd className="mt-0.5 text-[clamp(1rem,5vw,1.375rem)] font-bold leading-tight [overflow-wrap:anywhere]">{bath(fixCost)}</dd>
                        </div>
                    </dl>
        <div className="flex flex-col items-center w-full max-w-md mx-auto max-h-[calc(100dvh-20vh)] overflow-y-auto px-1 pb-24 select-none hide-scrollbar">
            <h1 className="text-h4 font-medium text-blackk text-center leading-snug shrink-0">
                มาลองแบ่งสัดส่วนเงินในแต่ละเดือนกันเถอะ
            </h1>
            {/* กราฟโดนัททึ */}
            <div className="relative w-full flex justify-center items-center my-[1.4vh] shrink-0">
                <svg viewBox="44 29 232 232" className="w-[clamp(170px,24dvh,220px)] h-auto drop-shadow-xs overflow-visible">
                    {segments.length === 0 && (
                        <path d={bgTrack} fill='#E9ECEF'/>
                    )}
                    {segments.map((seg) =>
                        seg.path && (<path key={seg.key} d={seg.path} fill={seg.color} />)
                    )}
                    {/* ข้อความรายได้รวมที่อยู่กลางโดนัททึ */}
                    <g className="pointer-events-none select-none">
                        <text x={CX} y={CY - 8} textAnchor="middle" className="fill-gray-600 text-[12px] font-medium">รายได้ทั้งหมด</text>
                        <text x={CX} y={CY + 16} textAnchor="middle" className="fill-gray-600 text-[18px] font-bold">{bath(totalIncome)}</text>
                    </g>
                </svg>
            </div>
            {/* ส่วนตรงดาน้ล่างเอาไว้ปรับในส่่วนของเงินออม */}
            <div className="flex flex-col gap-2 w-full shrink-0">
                {/* ช่องกรอก + ปรับตัวเลขการออม */}
                <div className="flex flex-col items-center w-full bg-[#f5F2FF] rounded-2xl px-4 py-3">
                    <span className="text-[13px] font-medium text-blackk mb-1.5">อยากเก็บเงินเดือนละ</span>
                    <div className="flex items-center justify-center gap-3 w-full">
                        {/* ปุ่มลบจนนวนเงิน */}
                        <button type="button" onClick={() => updateSaving(saving - STEP)} disabled={saving <= 0}
                            className="w-10 h-10 rounded-full bg-[#E6DFFF] text-[#4C3D8F] flex items-center justify-center shrink-0 transition-opacity active:scale-95 disabled:opacity-40 cursor-pointer"><IconMinus size={20} stroke={2.5} /></button>
                        {/* ตรงกลางที่แสดงจำนวนเงินแต่ก็สามารถกรอกได้ */}
                        <div className="flex items-center justify-center gap-1 bg-white border-[1.5px] border-[#C5BAFF] rounded-xl px-3.5 py-1 min-w-[130px] max-w-[175px] flex-1">
                            <input type="text" inputMode="numeric"
                                value={saving.toLocaleString("en-US")}
                                onChange={handleInputChange}
                                disabled={available <= 0 } 
                                className="w-full text-center text-xl font-bold text-[#5A489C] bg-transparent outline-none"/>
                            <span className="text-xl font-bold text-[#5A489C]">฿</span>
                        </div>
                        {/* ปุ่มเพิ่มจำนวนเงิน */}
                        <button type="button" onClick={() => updateSaving(saving + STEP)} disabled={saving >= available}
                            className="w-10 h-10 rounded-full bg-[#C5BAFF] text-[#4C3D8F] flex items-center justify-center shrink-0 transition-opacity active:scale-95 disabled:opacity-40 cursor-pointer"><IconPlus size={20} stroke={2.5} /></button>
                    </div>
                </div>
                {/* แสดงค่าใช้จ่าย */}
                <div className="flex items-center justify-between w-full bg-[#EFF7FF] rounded-2xl px-4 py-2.5">
                    <span className="text-sm font-medium text-blackk">ใช้จ่ายได้</span>
                    <span className="text-base font-bold text-blackk">{bath(spend)}</span>
                </div>
                {/* แสดงรายจ่ายประจำ */}
                <div className="flex items-center justify-between w-full bg-[#FDF0F4] rounded-2xl px-4 py-2.5">
                    <span className="text-sm font-medium text-blackk">รายจ่ายประจำ</span>
                    <span className="text-base font-bold text-blackk">{bath(fixCost)}</span>
                </div>
            </div>
        </div>
    )
}

