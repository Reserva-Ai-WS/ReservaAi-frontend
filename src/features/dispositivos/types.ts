export type DeviceType = "NOTEBOOK" | "HEADPHONE" | "TABLET";

export interface RequestDeviceDTO {
    deviceCategory: DeviceType;
    serialNumbers: string[];
}
