import { UsbDeviceInfo } from '../types';

interface WebUsbEndpointLike {
  endpointNumber: number;
  direction: 'in' | 'out';
  type: 'bulk' | 'interrupt' | 'isochronous';
}

interface WebUsbAlternateLike {
  interfaceClass: number;
  interfaceSubclass: number;
  interfaceProtocol: number;
  endpoints: WebUsbEndpointLike[];
}

interface WebUsbInterfaceLike {
  interfaceNumber: number;
  alternates: WebUsbAlternateLike[];
}

interface WebUsbConfigurationLike {
  interfaces: WebUsbInterfaceLike[];
}

interface WebUsbDeviceLike {
  vendorId: number;
  productId: number;
  manufacturerName?: string;
  productName?: string;
  serialNumber?: string;
  configuration?: WebUsbConfigurationLike | null;
  opened: boolean;
  open: () => Promise<void>;
  close: () => Promise<void>;
  selectConfiguration: (configValue: number) => Promise<void>;
  claimInterface: (interfaceNumber: number) => Promise<void>;
  releaseInterface: (interfaceNumber: number) => Promise<void>;
  transferOut: (endpointNumber: number, data: BufferSource) => Promise<{ status: string }>;
  transferIn: (endpointNumber: number, length: number) => Promise<{ status: string; data?: DataView }>;
}

interface NavigatorWithUsb {
  usb?: {
    requestDevice: (options: {
      filters: Array<{ classCode?: number; subclassCode?: number; protocolCode?: number }>;
    }) => Promise<WebUsbDeviceLike>;
  };
}

const VENDOR_ID_BRAND_MAP: Record<number, string> = {
  0x18d1: 'Google',
  0x04e8: 'Samsung',
  0x2717: 'Xiaomi',
  0x22d9: 'OPPO',
  0x2d95: 'Vivo',
  0x2a70: 'OnePlus',
  0x2e17: 'Nothing',
  0x0bb4: 'HTC',
  0x12d1: 'Huawei',
  0x0fce: 'Sony',
  0x22b8: 'Motorola',
  0x0b05: 'ASUS',
};

export interface WebUsbHandshakeResult {
  supported: boolean;
  connected: boolean;
  interfaceClaimed: boolean;
  deviceInfo?: UsbDeviceInfo;
  adbBanner?: string;
  statusMessageTh: string;
  statusMessageEn: string;
  requiresTerminalBridge?: boolean;
}

export function isWebUsbSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean((navigator as unknown as NavigatorWithUsb).usb?.requestDevice);
}

function buildAdbCnxnPacket(): Uint8Array {
  const banner = new TextEncoder().encode('host::features=shell_v2,cmd\0');
  const header = new Uint8Array(24);
  const view = new DataView(header.buffer);
  const CMD_CNXN = 0x4e584e43;
  const ADB_VERSION = 0x01000001;
  const MAX_DATA = 256 * 1024;

  let checksum = 0;
  for (let i = 0; i < banner.length; i += 1) {
    checksum = (checksum + banner[i]) >>> 0;
  }

  view.setUint32(0, CMD_CNXN, true);
  view.setUint32(4, ADB_VERSION, true);
  view.setUint32(8, MAX_DATA, true);
  view.setUint32(12, banner.length, true);
  view.setUint32(16, checksum, true);
  view.setUint32(20, CMD_CNXN ^ 0xffffffff, true);

  const packet = new Uint8Array(24 + banner.length);
  packet.set(header, 0);
  packet.set(banner, 24);
  return packet;
}

export async function connectAndroidViaWebUsb(): Promise<WebUsbHandshakeResult> {
  if (!isWebUsbSupported()) {
    return {
      supported: false,
      connected: false,
      interfaceClaimed: false,
      statusMessageTh: 'เบราว์เซอร์นี้ไม่รองรับ WebUSB — กรุณาใช้ Linux Mint Terminal หรือ Windows 11 PowerShell ด้านบน',
      statusMessageEn: 'WebUSB is unavailable in this browser. Use the Linux Mint Terminal or Windows 11 bridge instead.',
      requiresTerminalBridge: true,
    };
  }

  const usb = (navigator as unknown as NavigatorWithUsb).usb!;
  let dev: WebUsbDeviceLike;

  try {
    dev = await usb.requestDevice({
      filters: [{ classCode: 0xff, subclassCode: 0x42, protocolCode: 0x01 }],
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.toLowerCase().includes('no device selected') || msg.toLowerCase().includes('cancel')) {
      return {
        supported: true,
        connected: false,
        interfaceClaimed: false,
        statusMessageTh: 'ยกเลิกการเลือกอุปกรณ์ USB (หากไม่เห็นมือถือ ให้เปิด USB Debugging บนมือถือ)',
        statusMessageEn: 'USB device picker dismissed. Ensure USB Debugging is enabled on the phone.',
      };
    }
    return {
      supported: true,
      connected: false,
      interfaceClaimed: false,
      statusMessageTh: `ไม่สามารถเปิดหน้าต่างเลือก USB ได้: ${msg || 'Blocked by frame policy'}`,
      statusMessageEn: `Unable to open WebUSB chooser: ${msg || 'Blocked by frame policy'}`,
      requiresTerminalBridge: true,
    };
  }

  const brand = VENDOR_ID_BRAND_MAP[dev.vendorId] || dev.manufacturerName || 'Android';
  const serialRaw = (dev.serialNumber || `vid_${dev.vendorId.toString(16)}_${dev.productId.toString(16)}`)
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 16);
  const deviceInfo: UsbDeviceInfo = {
    serialHash: serialRaw.length >= 4 ? serialRaw : `usb_${dev.vendorId.toString(16)}`,
    manufacturer: dev.manufacturerName || brand,
    brand,
    model: dev.productName || `${brand} USB Device`,
    androidVersion: 'USB Direct',
    securityPatch: 'WebUSB Handshake',
    buildId: `VID:${dev.vendorId.toString(16).padStart(4, '0')} PID:${dev.productId.toString(16).padStart(4, '0')}`,
    buildFingerprint: 'webusb-fallback/no-root-probe',
    sdkInt: 35,
    kernel: 'USB Interface (0xff/0x42/0x01)',
    bootloader: 'adb-interface',
    selinuxMode: 'Fallback Only (Use Terminal)',
  };

  try {
    await dev.open();
    if (!dev.configuration) {
      await dev.selectConfiguration(1);
    }

    const adbIface = dev.configuration?.interfaces.find((iface) =>
      iface.alternates.some(
        (alt) => alt.interfaceClass === 0xff && alt.interfaceSubclass === 0x42 && alt.interfaceProtocol === 0x01
      )
    );

    if (!adbIface) {
      await dev.close();
      return {
        supported: true,
        connected: true,
        interfaceClaimed: false,
        deviceInfo,
        statusMessageTh: `พบ ${deviceInfo.model} ผ่าน USB แต่ไม่พบ ADB interface (เปิด USB Debugging ก่อน)`,
        statusMessageEn: `Found ${deviceInfo.model}, but ADB interface was not exposed. Enable USB Debugging.`,
      };
    }

    await dev.claimInterface(adbIface.interfaceNumber);
    const alt = adbIface.alternates.find(
      (a) => a.interfaceClass === 0xff && a.interfaceSubclass === 0x42 && a.interfaceProtocol === 0x01
    );
    const outEp = alt?.endpoints.find((e) => e.direction === 'out' && e.type === 'bulk');
    const inEp = alt?.endpoints.find((e) => e.direction === 'in' && e.type === 'bulk');

    let adbBanner = '';
    if (outEp && inEp) {
      const cnxn = buildAdbCnxnPacket();
      await dev.transferOut(outEp.endpointNumber, cnxn as unknown as BufferSource);
      const headerRes = await Promise.race([
        dev.transferIn(inEp.endpointNumber, 24),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1600)),
      ]);
      if (headerRes && headerRes.data && headerRes.data.byteLength >= 24) {
        const len = headerRes.data.getUint32(12, true);
        if (len > 0 && len < 4096) {
          const payloadRes = await dev.transferIn(inEp.endpointNumber, len);
          if (payloadRes.data) {
            adbBanner = new TextDecoder().decode(payloadRes.data.buffer);
          }
        }
      }
    }

    await dev.releaseInterface(adbIface.interfaceNumber).catch(() => undefined);
    await dev.close().catch(() => undefined);

    return {
      supported: true,
      connected: true,
      interfaceClaimed: true,
      deviceInfo,
      adbBanner,
      statusMessageTh: adbBanner
        ? `เชื่อมต่อ ${deviceInfo.model} ผ่าน WebUSB สำเร็จ — สำหรับสิทธิ์ Root (/data & su) ให้ใช้ Linux Mint Terminal`
        : `เชื่อมต่อ ${deviceInfo.model} ผ่าน WebUSB สำเร็จ (แตะยืนยัน RSA บนมือถือหากขึ้นหน้าต่าง และใช้ Linux Mint Terminal เพื่ออ่านสิทธิ์ Root)`,
      statusMessageEn: adbBanner
        ? `WebUSB handshake succeeded for ${deviceInfo.model}. Use Linux Mint Terminal for su root filesystem access.`
        : `Connected ${deviceInfo.model} via WebUSB. Use Linux Mint Terminal bridge for full su root inspection.`,
    };
  } catch (err: unknown) {
    await dev.close().catch(() => undefined);
    const msg = err instanceof Error ? err.message : '';
    const isClaimed =
      msg.toLowerCase().includes('claim') ||
      msg.toLowerCase().includes('busy') ||
      msg.toLowerCase().includes('unable to claim');

    return {
      supported: true,
      connected: true,
      interfaceClaimed: false,
      deviceInfo,
      requiresTerminalBridge: true,
      statusMessageTh: isClaimed
        ? `ตรวจพบ ${deviceInfo.model} แต่ระบบ ADB บน Linux Mint/Windows กำลังถือสาย USB อยู่ — แนะนำใช้แท็บ Linux Mint Terminal ด้านซ้ายเพื่ออ่าน Root ได้ทันที (หรือรัน adb kill-server หากต้องการใช้ WebUSB)`
        : `พบ ${deviceInfo.model} (${msg || 'ต้องยืนยันสิทธิ์ udev/USB บนระบบ'}) — ใช้คำสั่ง Linux Mint Terminal เพื่อซิงก์สิทธิ์ Root`,
      statusMessageEn: isClaimed
        ? `Detected ${deviceInfo.model}, but host ADB daemon holds the USB interface. Use the Linux Mint Terminal tab (or run 'adb kill-server' for direct WebUSB).`
        : `Detected ${deviceInfo.model} (${msg}). Use the Linux Mint Terminal bridge for full ADB & su root access.`,
    };
  }
}
