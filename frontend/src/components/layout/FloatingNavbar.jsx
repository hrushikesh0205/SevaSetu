import { useState } from "react";
import {
    Bell,
    Wallet,
    ChevronDown,
    Search,
} from "lucide-react";

const FloatingNavbar = () => {
    const [open, setOpen] = useState(false)

    return (
        <nav className="fixed top-4 left-1/2 z-50 w-[92%] -translate-x-1/2 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl shadow-lg">
            <div className="flex items-center justify-between px-6 py-3">

                {/* 🔹 Logo */}
                <div className="flex items-center">
                    <img
                        src="/Maidaan Logo/logonobg.png"
                        alt="Maidaan Logo"
                        className="h-10 w-auto scale-240"
                    />
                </div>


                {/* 🔹 Center Search (Dropdown Trigger) */}
                <div className="relative w-[320px]">
                    <div
                        onClick={() => setOpen(!open)}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 bg-white/70 px-4 py-2 text-sm text-gray-500 shadow-sm transition hover:bg-white"
                    >
                        <div className="flex items-center gap-2">
                            <Search size={16} />
                            <span>Search turfs, locations...</span>
                        </div>
                        <ChevronDown size={16} />
                    </div>

                    {/* 🔽 Dropdown */}
                    {open && (
                        <div className="absolute mt-3 w-full rounded-xl border border-gray-200 bg-white shadow-xl">
                            <ul className="text-sm text-gray-700">
                                <li className="cursor-pointer px-4 py-2 hover:bg-gray-100">
                                    Turf Bookings
                                </li>
                                <li className="cursor-pointer px-4 py-2 hover:bg-gray-100">
                                    Locations
                                </li>
                                <li className="cursor-pointer px-4 py-2 hover:bg-gray-100">
                                    Upcoming Matches
                                </li>
                            </ul>
                        </div>
                    )}
                </div>

                {/* 🔹 Right Icons */}
                <div className="flex items-center gap-5">

                    {/* Notification */}
                    <button className="relative rounded-full p-2 hover:bg-white/70">
                        <Bell size={20} className="text-gray-700" />
                        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-green-500" />
                    </button>

                    {/* Wallet */}
                    <button className="rounded-full p-2 hover:bg-white/70">
                        <Wallet size={20} className="text-gray-700" />
                    </button>

                    {/* Profile */}
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-200 text-sm font-medium text-gray-700">
                        DN
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default FloatingNavbar;
