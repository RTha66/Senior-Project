import React from "react";
import { Outlet } from "react-router-dom";
import BottomTabBar from "../components/BottomTabBar";

export default function MainLayout() {
    return (
        <div className="h-dvh overflow-hidden min-h-screen bg-bgpage flex flex-col">
            <main className="flex-1 overflow-y-auto overscroll-y-contain">
                <Outlet />
            </main>
            <BottomTabBar />
        </div>
    )
}