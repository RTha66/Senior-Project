import React, { useEffect } from "react";
import { Routes, Route, useLocation } from 'react-router-dom';
import MainLayout from "../layouts/MainLayout";
import IconRabbit from '../assets/rabbitAnimate.svg';
import { PATH } from './path';

import OnboardingPage from '../pages/Onboarding/OnboardingPage';
import DashboardPage from '../pages/Dashboard/DashboardPage';
import TransactionsPage from '../pages/Transactions/TransactionsPage';
import GoalsPage from '../pages/Goals/GoalsPage';
import CalculatorsPage from '../pages/Calculators/CalculatorsPage';
import SettingPage from '../pages/Setting/SettingPage';

const PAGE_TITLES = {
    '/': 'เริ่มต้นใช้งาน',
    '/dashboard': 'หน้าหลัก',
    '/transactions': 'รายรับ - รายจ่าย',
    '/goals': 'เป้าหมาย',
    '/calculators': 'คำนวณ',
    '/setting': 'ตั้งค่า',
}

// const PageLoader = () => (
//     <div className="flex flex-col h-screen items-center justify-center gap-3">
//         <img src={IconRabbit} alt="Loading..." className="w-[30%] h-auto animate-pulse" />
//         <p className="text-gray-600">กำลังโหลด...</p>
//     </div>
// );

export default function AppRoutes() {
    // return <PageLoader />
    const { pathname } = useLocation();
    useEffect(() => {
        document.title = PAGE_TITLES[pathname] || 'Coney';
    }, [pathname])

        return (
        <Routes>
            {/* Public Routes */}
            <Route path={PATH.ROOT} element={<OnboardingPage />} />

            {/* Route ใน MainLayout */}
            <Route element={<MainLayout />}>
                <Route path={PATH.DASHBOARD} element={<DashboardPage />} />
                <Route path={PATH.TRANSACTIONS} element={<TransactionsPage />} />
                <Route path={PATH.GOALS} element={<GoalsPage />} />
                <Route path={PATH.CALCULATORS} element={<CalculatorsPage />} />
                <Route path={PATH.SETTING} element={<SettingPage />} />
            </Route>

            {/* 404 Not Found Page*/}
            <Route path="*" element={<div>404 Page Not Found</div>} />
        </Routes>
    );
}
