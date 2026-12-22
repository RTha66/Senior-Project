import React from "react";
import IconRabbit from '../assets/rabbitAnimate.svg';

export default function PageLoader() {
    return (
        <div className="flex flex-col h-dvh items-center justify-center gap-3">
            <img src={IconRabbit} alt="Loading..." className="w-[30%] h-auto animate-pulse" />
            <p className="text-gray-600">กำลังโหลด...</p>
        </div>
    );
}

