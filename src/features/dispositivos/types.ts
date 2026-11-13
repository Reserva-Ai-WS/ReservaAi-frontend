export type DeviceType = "NOTEBOOK" | "HEADPHONE" | "TABLET";

export interface Device {
    id: string;
    deviceCategory: DeviceType;
    serialNumber: string;
}

export interface RequestDeviceDTO {
    deviceCategory: DeviceType;
    serialNumbers: string[];
}
