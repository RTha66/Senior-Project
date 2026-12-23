import React from "react";
import { useNavigate } from "react-router-dom";

import { resetOnboarding } from "../../services/userService";

export default function SettingPage() {
    const navigate = useNavigate();

    const handleReset = async () => {
        await resetOnboarding();
        navigate('/');
    }

    return (
        <>
        </>
    );
}