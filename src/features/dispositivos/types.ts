export type DeviceType = "NOTEBOOK" | "HEADPHONE" | "TABLET";

export interface Device {
    id: string;
    deviceCategory: DeviceType;
    serialNumber: string;
    /** Current status: whether the device can be reserved. */
    available: boolean;
}

export interface RequestDeviceDTO {
    deviceCategory: DeviceType;
    serialNumbers: string[];
}
