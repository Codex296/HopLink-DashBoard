import type { SosAlert } from '../types/sos';

/**
 * Explicitly separated DEMO dataset.
 * Never loaded automatically in production mode; only used when the operator
 * explicitly activates DEMO MODE in Settings or via the unconfigured/offline preview control.
 */
export function getDemoAlerts(): SosAlert[] {
  const now = Date.now();
  return [
    {
      packetId: 'DEMO-PKT-9041',
      senderNodeId: 'demo-node-a1',
      senderName: 'DEMO: Civilian Unit A1',
      message:
        'DEMO: Rising floodwater near main road bridge. Three adults stranded on second floor, requesting evacuation.',
      hopCount: 3,
      hopPath: ['Civilian Unit A1', 'Relay Node B4', 'Relay Node C2', 'Gateway Phone D1'],
      gatewayNodeId: 'demo-gw-d1',
      gatewayName: 'DEMO: Gateway Phone D1',
      createdAtMs: now - 4 * 60 * 1000,
      uploadedAtMs: now - 3 * 60 * 1000 - 45000,
      latitude: 12.9716,
      longitude: 77.5946,
      accuracyMeters: 14,
      receivedAt: new Date(now - 3 * 60 * 1000 - 40000).toISOString(),
    },
    {
      packetId: 'DEMO-PKT-9038',
      senderNodeId: 'demo-node-f7',
      senderName: 'DEMO: Civilian Unit F7',
      message:
        'DEMO: Structural wall collapse in east sector residential block. One person with leg injury, unable to walk.',
      hopCount: 2,
      hopPath: ['Civilian Unit F7', 'Relay Node M2', 'Gateway Phone D1'],
      gatewayNodeId: 'demo-gw-d1',
      gatewayName: 'DEMO: Gateway Phone D1',
      createdAtMs: now - 18 * 60 * 1000,
      uploadedAtMs: now - 17 * 60 * 1000 - 20000,
      latitude: 12.9784,
      longitude: 77.6031,
      accuracyMeters: 22,
      receivedAt: new Date(now - 17 * 60 * 1000 - 15000).toISOString(),
    },
    {
      packetId: 'DEMO-PKT-9032',
      senderNodeId: 'demo-node-k3',
      senderName: 'DEMO: Civilian Unit K3',
      message:
        'DEMO: Power and cellular outage in coastal shelter. Insulin supply low for two elderly residents.',
      hopCount: 4,
      hopPath: [
        'Civilian Unit K3',
        'Relay Node R1',
        'Relay Node R5',
        'Relay Node R8',
        'Gateway Phone G3',
      ],
      gatewayNodeId: 'demo-gw-g3',
      gatewayName: 'DEMO: Gateway Phone G3',
      createdAtMs: now - 49 * 60 * 1000,
      uploadedAtMs: now - 48 * 60 * 1000,
      latitude: null,
      longitude: null,
      accuracyMeters: null,
      receivedAt: new Date(now - 47 * 60 * 1000 - 50000).toISOString(),
    },
    {
      packetId: 'DEMO-PKT-9025',
      senderNodeId: 'demo-node-p9',
      senderName: 'DEMO: Civilian Unit P9',
      message:
        'DEMO: Road blocked by fallen power lines and debris near junction 4. Vehicles cannot pass.',
      hopCount: 1,
      hopPath: ['Civilian Unit P9', 'Gateway Phone G3'],
      gatewayNodeId: 'demo-gw-g3',
      gatewayName: 'DEMO: Gateway Phone G3',
      createdAtMs: now - 2 * 60 * 60 * 1000,
      uploadedAtMs: now - 2 * 60 * 60 * 1000 + 8000,
      latitude: 12.9632,
      longitude: 77.5855,
      accuracyMeters: 9,
      receivedAt: new Date(now - 2 * 60 * 60 * 1000 + 11000).toISOString(),
    },
  ];
}
