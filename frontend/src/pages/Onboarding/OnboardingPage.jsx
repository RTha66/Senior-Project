import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { checkHasOnboarded, completeOnboarding } from '../../services/userService';

import bunny from '../../assets/bunny.svg';
import carrot from '../../assets/carrot.svg';

import StepNav from './StepNav';
import ExpenseQuestion from './ExpenseQuestion';
import IncomeQusetion from './IncomeQuestion';
import BudgetQuestion from './BudgetQuestion';
import PageLoader from '../../components/PageLoader';

function OnboardingPage(){
    const navigate = useNavigate();
    const [step, setStep] = useState(0);

    // เก็บเปอร์เซ็นค่าใช้จ่าย เอามาใส่ใน Onboarding เพราะว่าไม่งั้นถ้าใส่ในหน้าย่อยของแต่ละคำถามพอเราเปลี่ยนหน้าก็จะทำให้ค่าหาย เพราะจะบันทึกทีหลัง
    const [spendPct, setSpendPct] = useState(null);
    const [savingAmount, setSavingAmount] = useState(null);

    const [isChecking, setIsChecking] = useState(true);

    useEffect(() => {
        async function verifyStatus() {
            // await new Promise((r) => setTimeout(r, 1500));
            try {
                const isCompleted = await checkHasOnboarded();
                if (isCompleted) {
                    navigate('/dashboard', { replace: true});
                } else {
                    setIsChecking(false);
                }
            } catch (err) {
                console.error(err)
                setIsChecking(false)
            }
        }
        verifyStatus();
        // navigate เป็นค่าไม่เปลี่ยนแปลงอยู่แล้วการเอามาใส่เพราะว่าถ้าหยิบตัวแปรภายนอกมาใช้ใน useEffect ต้องใส่ใน [] ด้วย
        // ถ้าค่าไม่เปลี่ยนแปลงก็เหมือน [] เปล่าๆก็คือรันแค่ตอนแรกที่เปิดหน้าเว็บขึ้นมารอบเดียว
    },  [navigate]);

    // ดักจับตอนกด Next ในข้อสุดท้าย เพื่อส่งค่าต่อเมื่อกดในฟังก์ชันที่ 5
    const handelNext = async () => {
        if (step >= 3) {
            // บันทึกสถานะว่าทำเสร็จแล้ว และส่งค่าออกไป
            await completeOnboarding({ incomeItems, expenseItems, savingAmount, spendPct });
            navigate('/dashboard');
        } else {
            setStep(step + 1);
        }
    }

    const totalQuestions = [1, 2, 3];

    // const [salary, setSalary] = useState('');
    const [incomeItems, setIncomeItems] = useState([
        {id: 1, name: 'เงินเดือน', checked: false, amount: '', date: '25'},
        {id: 2, name: 'รายได้เสริม', checked: false, amount: '', date: ''},
    ])

    const [expenseItems, setExpenseItems] = useState([
        {id: 1, name: 'ค่าโทรศัพท์', checked: false, amount: '', date: '' },
        {id: 2, name: 'ค่าที่พัก', checked: false, amount: '', date: '' },
        {id: 3, name: 'ค่าเน็ต', checked: false, amount: '', date: '' },
    ])
    
    const getBunnyPosition = () => {
        if (step === 0) return 'translate-y-[calc(100vh-90vw)]';
        // if (step === 1) return 'translate-y-[calc(53vh-75vw)]';
        return 'translate-y-[-10vh]';
    }
    // ฟังก์ชันช่วยเหลือจะเป็น ขึ้นต้นด้วยตัวเล็ก
    const question = () => {
        switch(step) {
            case 1:
                return <IncomeQusetion items={incomeItems} setItems={setIncomeItems} />
            case 2:
                return <ExpenseQuestion items={expenseItems} setItems={setExpenseItems} />
            case 3:
                return <BudgetQuestion incomeItems={incomeItems} expenseItems={expenseItems} spendPct={spendPct} onSpendChange={setSpendPct} savingAmount={savingAmount} onSavingChange={setSavingAmount} />
            default:
                return null;
        }
    }
    
    // ส่งค่าเป็น True or False โดยถ้าเป็น True คือ ไม่แสดง ส่วนถ้าเป็น False คือแสดง
    // ถ้าเข้าเงื่อนไขด้านล่างก็คือเป็น true ก็คือไม่แสดง
    const isNextDisabled = () => {
        switch (step){
            case 1:
                // return !salary || Number(salary) <= 0;
                const hasValidIncome = incomeItems.some(
                    (item) => item.checked && Number(item.amount) > 0
                );
                return !hasValidIncome;
                // return false;
            case 2:
                return false;
            case 3:
                return false;
            default:
                return false;
        }
    }

    if (isChecking) return <PageLoader />;

    return (
        // ใช้ min-h-[100dvh] เพราะว่ามันจะรวมในส่วนของแถบ URL มาด้วย ถ้าเป็น vh ธรรมดาจะไม่รวมจะทำให้ตอนแสดงมันจะโดนบังได้
        // ใน tailwind เปลี่ยนเป็น -dvh = 100dvh
        <div className="bg-babyblue w-full min-h-dvh relative overflow-hidden flex flex-col">
            {step > 0 && (
                // progressbar
                // ใช้ left-0 เพราะว่าพอใช้ absolute กับ w-full บราวเซอร์ก็งงว่าความกว้างคือตรงไหนแต่ถ้าเติม left-0 คือชิดซ้ายก็ให้เริ่มที่ขอบจอและค่อยกางความกว้างไป่ี
                <div className='absolute top-[6vh] w-full left-0 flex justify-center items-center gap-[1.2vh] z-30'>
                    {totalQuestions.map((num) => ( num === step ?
                        (
                            <img src={carrot} alt='carrot' className='w-[3vw]' key={num}/>
                        ) : (
                            <div className='w-[2.5vw] h-[2.5vw] bg-[#d3d3d3] rounded-full' key={num}/>
                        )
                    ))}
                </div>
            )}
            {/* 
                ${step != 0 ? 'opacity-0 invisible' : 'opacity-100 visible'} คือ Ternary Operator
            */}
            {/* หน้าแรก step 0 */}
            <div className={`absolute top-[15vh] flex flex-col items-center w-full h-dvh gap-[2vh] text-center z-10 transition-all duration-500 ease-in-out ${step != 0 ? 'opacity-0 invisible' : 'opacity-100 visible'}`}>
                <p>ยินดีต้อนรับเข้าสู่</p>
                <h1>Coney</h1>
                <p>มาเริ่มจัดการด้านการเงินด้วยกันเถอะ</p>
                <button onClick={() => setStep(1)} 
                    className='bg-white rounded-full w-[75vw] h-[7vh] mt-[2vh] text-center text-gray-800 font-bold text-[clamp(0.8rem,7vw,1.5rem)]'
                    >Start</button>
            </div>
            <div className={`absolute left-0 w-full h-screen flex flex-col items-center transition-transform duration-700 ease-in-out z-10 ${getBunnyPosition()}`}>
                {/* กระต่ายน้อยสุดน่ารักมุ๊มิ๊ๆ ปุ๊ปิ๊ๆ อุ๊อิ๊ๆ */}
                <img src={bunny} alt='bunny' className='w-[110%] block justify-center z-[20]' />
                {/* ข้อความด้านล่างกระต่าย */}
                <div className='bg-white w-full h-[150vh] flex flex-1 p-0 -mt-[5vw] text-center relative z-20'>
                    {step >= 1 && (
                        <div className='flex flex-col flex-1 items-center w-full px-[6vw] pb-[15vh]'>
                            {question()}
                        </div>
                    )}
                </div>
            </div>
            {/* แถบตรง navbar ด้านล่าง */}
            {step >= 1 && (
                <div className='absolute bottom-0 left-0 w-full bg-white z-50 px-[6vw] pt-[2vh] pb-[3vh]'>
                    <StepNav
                        onBack={() => setStep(step - 1)}
                        onNext={handelNext}
                        disable={isNextDisabled()}
                    />
                </div>
            )}
        </div>
    );
}

export default OnboardingPage;