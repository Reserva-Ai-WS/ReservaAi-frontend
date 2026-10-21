import type { DeviceType } from "@/lib/api/device";

export type DeviceRole = "MANAGEMENT" | "WEG";

const DEVICE_PERMISSIONS: Record<DeviceRole, DeviceType[]> = {
    MANAGEMENT: ["TABLET"],
    WEG: ["NOTEBOOK", "HEADPHONE"],
};

export function getAllowedDeviceTypes(
    role: DeviceRole
): DeviceType[] {
    return DEVICE_PERMISSIONS[role];
}