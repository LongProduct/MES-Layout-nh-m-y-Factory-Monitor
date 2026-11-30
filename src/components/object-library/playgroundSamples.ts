import craftsmanPortrait from '../../assets/images/worker_avatar_craftsman_1796056576924.jpg';
import technicianPortrait from '../../assets/images/worker_avatar_technician_1796056577518.jpg';

export interface PlaygroundSampleConfig {
  workerPhotoA: string;
  workerPhotoB: string;
  sampleWorkerName: string;
  sampleWorkerCode: string;
  sampleOverlayWorkerName: string;
  sampleOverlayWorkerCode: string;
  sampleMachineCode: string;
  sampleBagCode: string;
  sampleBagQty: number;
  sampleStatusCode: string;
  sampleStatusColor: string;
}

/**
 * Preview fixtures strictly scoped to the internal Object Playground.
 * Individual Object components remain 100% prop-driven with zero hardcoded domain data.
 */
export const DEFAULT_PLAYGROUND_SAMPLE: PlaygroundSampleConfig = {
  workerPhotoA: craftsmanPortrait,
  workerPhotoB: technicianPortrait,
  sampleWorkerName: 'Trần Minh Hải',
  sampleWorkerCode: 'NV-104',
  sampleOverlayWorkerName: 'Lê Thu Hà',
  sampleOverlayWorkerCode: 'NV-218',
  sampleMachineCode: 'LSR-01',
  sampleBagCode: 'BG-0412',
  sampleBagQty: 6,
  sampleStatusCode: 'ON',
  sampleStatusColor: '#16A34A',
};

export const MES_PREVIEW_STATUSES: Array<{
  code: string;
  color: string;
  label: string;
}> = [
  { code: 'ON', color: '#16A34A', label: 'Đang thực thi (ON)' },
  { code: 'SETUP', color: '#2563EB', label: 'Chuẩn bị (SETUP)' },
  { code: 'IN', color: '#EAB308', label: 'Nhận Bag (IN)' },
  { code: 'OFF', color: '#F97316', label: 'Tạm dừng (OFF)' },
  { code: 'OUT', color: '#64748B', label: 'Hoàn tất (OUT)' },
];
