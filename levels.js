/* ==========================================================================
   levels.js - 15 Handcrafted Manuscript Surveying Puzzles
   World coordinates: 1200 x 720
   ========================================================================== */
(function (root) {
  'use strict';

  const LEVELS = [
    // LEVEL 1: Introduction to the theodolite and aiming
    {
      id: 1,
      roman: 'I',
      title: 'The First Sighting',
      subtitle: 'Introduction to the Theodolite',
      objective: 'Aim the brass scope at the glowing Bridge Socket (0°) and press Activate.',
      parTimeSec: 40,
      star2Score: 700,
      star3Score: 950,
      resources: { seals: 2, energy: 4, brass: 2, material: 2, ink: 2 },
      theodolites: [
        { id: 't1', name: 'Instrument I', x: 340, y: 454, initialAngle: -32, minAngle: -85, maxAngle: 45 }
      ],
      platforms: [
        { x: 90, y: 460, w: 270, h: 190, label: 'West Tower' },
        { x: 740, y: 460, w: 340, h: 190, label: 'East Bastion' }
      ],
      sockets: [
        {
          id: 's1',
          x: 755,
          y: 454,
          bridgeStartX: 355,
          bridgeStartY: 454,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 0 }
        }
      ],
      seals: [
        { id: 'seal1', x: 540, y: 270, cost: { energy: 1 } }
      ],
      conveyors: [],
      obstacles: [],
      stoppers: [],
      inkZones: [],
      cargo: [],
      destinations: [],
      depots: [],
      winCondition: { viaducts: 1 }
    },

    // LEVEL 2: Construct the first laser viaduct & transport Golden Orb
    {
      id: 2,
      roman: 'II',
      title: 'The Golden Viaduct',
      subtitle: 'Bridge the Abyss for the Seal Orb',
      objective: 'Construct the sloped laser viaduct so the Golden Orb rolls to the Sanctuary.',
      parTimeSec: 45,
      star2Score: 850,
      star3Score: 1120,
      resources: { seals: 2, energy: 4, brass: 2, material: 2, ink: 2 },
      theodolites: [
        { id: 't1', name: 'Instrument I', x: 350, y: 384, initialAngle: -30, minAngle: -80, maxAngle: 60 }
      ],
      platforms: [
        { x: 90, y: 390, w: 280, h: 260, label: 'Scriptorium' },
        { x: 730, y: 470, w: 360, h: 180, label: 'Sanctuary' }
      ],
      sockets: [
        {
          id: 's1',
          x: 745,
          y: 464,
          bridgeStartX: 360,
          bridgeStartY: 384,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 0 }
        }
      ],
      seals: [],
      conveyors: [
        // Gentle launch roller that only moves once player builds or gently holds on a slow conveyor
        { id: 'c1', x: 140, y: 390, w: 210, direction: 1, speed: 34 }
      ],
      obstacles: [],
      stoppers: [
        { x: 95, y: 345, w: 16, h: 45 }
      ],
      inkZones: [],
      cargo: [
        { id: 'orb1', kind: 'orb', x: 165, y: 376, w: 26, h: 26, required: true }
      ],
      destinations: [
        { id: 'd1', x: 940, y: 410, w: 80, h: 60, label: 'Sanctuary' }
      ],
      depots: [],
      winCondition: { viaducts: 1, deliveries: 1 }
    },

    // LEVEL 3: Introduce resource limitations (avoid the costly decoy bridge)
    {
      id: 3,
      roman: 'III',
      title: 'Measured Provisions',
      subtitle: 'Choose the Economical Span',
      objective: 'Link the platforms via the lower Depot span; avoid the costly Upper Decoy.',
      parTimeSec: 55,
      star2Score: 1050,
      star3Score: 1350,
      resources: { seals: 2, energy: 3, brass: 2, material: 2, ink: 1 },
      theodolites: [
        { id: 't1', name: 'High Scope', x: 250, y: 270, initialAngle: -10, minAngle: -60, maxAngle: 75 }
      ],
      platforms: [
        { x: 80, y: 460, w: 260, h: 190, label: 'Supply Dock' },
        { x: 470, y: 460, w: 240, h: 190, label: 'Relay Pier' },
        { x: 500, y: 220, w: 180, h: 40, label: 'Dead Spire' },
        { x: 860, y: 460, w: 260, h: 190, label: 'Sanctuary' }
      ],
      sockets: [
        // Decoy wasteful upper bridge
        {
          id: 's_decoy',
          x: 515,
          y: 214,
          bridgeStartX: 275,
          bridgeStartY: 265,
          cost: { seals: 2, energy: 2, brass: 2, material: 2, ink: 1 }
        },
        // Efficient Bridge 1
        {
          id: 's1',
          x: 485,
          y: 454,
          bridgeStartX: 335,
          bridgeStartY: 454,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 0 }
        },
        // Efficient Bridge 2
        {
          id: 's2',
          x: 875,
          y: 454,
          bridgeStartX: 705,
          bridgeStartY: 454,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 0 }
        }
      ],
      seals: [],
      conveyors: [
        { id: 'c1', x: 120, y: 460, w: 205, direction: 1, speed: 32 },
        { id: 'c2', x: 485, y: 460, w: 210, direction: 1, speed: 56 }
      ],
      obstacles: [],
      stoppers: [{ x: 85, y: 410, w: 16, h: 50 }],
      inkZones: [],
      cargo: [
        { id: 'crate1', kind: 'seal_crate', x: 145, y: 446, required: true }
      ],
      destinations: [
        { id: 'd1', x: 895, y: 400, w: 84, h: 60, label: 'Vault' }
      ],
      depots: [
        { id: 'dep1', x: 565, y: 416, w: 46, h: 44, grant: { seals: 1, brass: 1, material: 1, energy: 1 } }
      ],
      winCondition: { socketIds: ['s1', 's2'], deliveries: 1 }
    },

    // LEVEL 4: Introduce the first conveyor
    {
      id: 4,
      roman: 'IV',
      title: 'The Brass Track',
      subtitle: 'Mechanical Material Transport',
      objective: 'Build the viaduct before the conveyor carries the Material Chest into the chasm.',
      parTimeSec: 50,
      star2Score: 950,
      star3Score: 1250,
      resources: { seals: 2, energy: 4, brass: 2, material: 2, ink: 2 },
      theodolites: [
        { id: 't1', name: 'Instrument I', x: 240, y: 310, initialAngle: -35, minAngle: -75, maxAngle: 75 }
      ],
      platforms: [
        { x: 80, y: 470, w: 360, h: 180, label: 'Workshop' },
        { x: 720, y: 470, w: 370, h: 180, label: 'Foundry' }
      ],
      sockets: [
        {
          id: 's1',
          x: 735,
          y: 464,
          bridgeStartX: 432,
          bridgeStartY: 464,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        }
      ],
      seals: [],
      conveyors: [
        { id: 'c1', x: 110, y: 470, w: 318, direction: 1, speed: 34 }
      ],
      obstacles: [],
      stoppers: [{ x: 85, y: 420, w: 16, h: 50 }],
      inkZones: [],
      cargo: [
        { id: 'mat1', kind: 'material_crate', x: 135, y: 456, required: true }
      ],
      destinations: [
        { id: 'd1', x: 755, y: 410, w: 88, h: 60, label: 'Foundry' }
      ],
      depots: [],
      winCondition: { viaducts: 1, deliveries: 1 }
    },

    // LEVEL 5: Teach the third-activation conveyor reversal
    {
      id: 5,
      roman: 'V',
      title: 'The Third Turn',
      subtitle: 'Every 3rd Activation Reverses Conveyors',
      objective: 'Bridge the left chasm, then pulse Chronicle Seals until Activation 3 reverses the conveyor.',
      parTimeSec: 60,
      star2Score: 1000,
      star3Score: 1320,
      resources: { seals: 2, energy: 6, brass: 2, material: 2, ink: 2 },
      theodolites: [
        { id: 't1', name: 'Instrument I', x: 260, y: 270, initialAngle: 10, minAngle: -75, maxAngle: 75 }
      ],
      platforms: [
        { x: 80, y: 470, w: 260, h: 180, label: 'Vault West' },
        { x: 520, y: 470, w: 470, h: 180, label: 'Gear Terrace' }
      ],
      sockets: [
        {
          id: 's1',
          x: 532,
          y: 464,
          bridgeStartX: 332,
          bridgeStartY: 464,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 0 }
        }
      ],
      seals: [
        { id: 'seal1', x: 640, y: 230, cost: { energy: 1 } },
        { id: 'seal2', x: 860, y: 270, cost: { energy: 1 } }
      ],
      conveyors: [
        // Starts moving RIGHT (+1) safely against right stopper; Activation 3 reverses LEFT (-1)!
        { id: 'c1', x: 540, y: 470, w: 410, direction: 1, speed: 82 }
      ],
      obstacles: [],
      stoppers: [
        { x: 960, y: 420, w: 22, h: 50 }
      ],
      inkZones: [],
      cargo: [
        { id: 'crate1', kind: 'seal_crate', x: 840, y: 456, required: true }
      ],
      destinations: [
        { id: 'd1', x: 225, y: 410, w: 88, h: 60, label: 'Vault' }
      ],
      depots: [],
      winCondition: { viaducts: 1, deliveries: 1, minActivations: 3 }
    },

    // LEVEL 6: Introduce fading marginalia ink
    {
      id: 6,
      roman: 'VI',
      title: 'Fading Calligraphy',
      subtitle: 'Preserve Ancient Marginalia Ink',
      objective: 'Restore or beat the fading Ink Zone, construct the viaduct, and deliver the Seal.',
      parTimeSec: 55,
      star2Score: 1050,
      star3Score: 1400,
      resources: { seals: 2, energy: 4, brass: 2, material: 2, ink: 5 },
      theodolites: [
        { id: 't1', name: 'Instrument I', x: 350, y: 454, initialAngle: -30, minAngle: -80, maxAngle: 45 }
      ],
      platforms: [
        { x: 90, y: 460, w: 275, h: 190, label: 'Scriptorium' },
        { x: 740, y: 460, w: 340, h: 190, label: 'Archive' }
      ],
      sockets: [
        {
          id: 's1',
          x: 755,
          y: 454,
          bridgeStartX: 355,
          bridgeStartY: 454,
          inkZoneId: 'ink1',
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        }
      ],
      seals: [],
      conveyors: [
        { id: 'c1', x: 120, y: 460, w: 225, direction: 1, speed: 40 }
      ],
      obstacles: [],
      stoppers: [{ x: 95, y: 410, w: 16, h: 50 }],
      inkZones: [
        { id: 'ink1', name: 'Archive Sigil', x: 690, y: 365, w: 150, h: 130, initialInk: 60, fadeRate: 4.0, restoreCost: { ink: 2 } }
      ],
      cargo: [
        { id: 'crate1', kind: 'seal_crate', x: 145, y: 446, required: true }
      ],
      destinations: [
        { id: 'd1', x: 775, y: 400, w: 84, h: 60, label: 'Archive' }
      ],
      depots: [],
      winCondition: { viaducts: 1, deliveries: 1 }
    },

    // LEVEL 7: Combine conveyors and sloped laser construction
    {
      id: 7,
      roman: 'VII',
      title: 'Gears & Beams',
      subtitle: 'Sloped Laser Viaduct & Reversal',
      objective: 'Build the downward viaduct and trigger the 3rd activation to launch the cargo.',
      parTimeSec: 65,
      star2Score: 1100,
      star3Score: 1450,
      resources: { seals: 2, energy: 6, brass: 2, material: 2, ink: 3 },
      theodolites: [
        { id: 't1', name: 'Instrument I', x: 520, y: 230, initialAngle: 15, minAngle: -60, maxAngle: 85 }
      ],
      platforms: [
        { x: 90, y: 350, w: 340, h: 290, label: 'Upper Mill' },
        { x: 760, y: 500, w: 340, h: 150, label: 'Lower Quay' }
      ],
      sockets: [
        {
          id: 's1',
          x: 775,
          y: 494,
          bridgeStartX: 422,
          bridgeStartY: 344,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        }
      ],
      seals: [
        { id: 'seal1', x: 760, y: 230, cost: { energy: 1 } },
        { id: 'seal2', x: 890, y: 310, cost: { energy: 1 } }
      ],
      conveyors: [
        // Starts moving LEFT (-1) against stopper; 3rd activation reverses RIGHT (+1) down sloped bridge!
        { id: 'c1', x: 120, y: 350, w: 300, direction: -1, speed: 84 }
      ],
      obstacles: [],
      stoppers: [{ x: 94, y: 300, w: 20, h: 50 }],
      inkZones: [],
      cargo: [
        { id: 'crate1', kind: 'material_crate', x: 200, y: 336, required: true }
      ],
      destinations: [
        { id: 'd1', x: 795, y: 440, w: 84, h: 60, label: 'Quay' }
      ],
      depots: [],
      winCondition: { viaducts: 1, deliveries: 1 }
    },

    // LEVEL 8: Introduce multiple platforms
    {
      id: 8,
      roman: 'VIII',
      title: 'Archipelago of Towers',
      subtitle: 'Connect Four Separated Platforms',
      objective: 'Construct 3 chained viaducts to guide the Golden Orb across the archipelago.',
      parTimeSec: 70,
      star2Score: 1350,
      star3Score: 1700,
      resources: { seals: 4, energy: 5, brass: 4, material: 4, ink: 3 },
      theodolites: [
        { id: 't1', name: 'Belfry Scope', x: 190, y: 210, initialAngle: 20, minAngle: -45, maxAngle: 80 }
      ],
      platforms: [
        { x: 80, y: 430, w: 210, h: 220, label: 'West Spire' },
        { x: 390, y: 460, w: 180, h: 190, label: 'Isle I' },
        { x: 670, y: 490, w: 180, h: 160, label: 'Isle II' },
        { x: 940, y: 520, w: 200, h: 130, label: 'Sanctum' }
      ],
      sockets: [
        {
          id: 's1',
          x: 402,
          y: 454,
          bridgeStartX: 282,
          bridgeStartY: 424,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 0 }
        },
        {
          id: 's2',
          x: 682,
          y: 484,
          bridgeStartX: 562,
          bridgeStartY: 454,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        },
        {
          id: 's3',
          x: 952,
          y: 514,
          bridgeStartX: 842,
          bridgeStartY: 484,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        }
      ],
      seals: [],
      conveyors: [
        // Starts LEFT (-1) safely against stopper; Activation 3 (after 3rd bridge) reverses RIGHT (+1)!
        { id: 'c1', x: 105, y: 430, w: 175, direction: -1, speed: 70 },
        { id: 'c2', x: 405, y: 460, w: 155, direction: -1, speed: 70 },
        { id: 'c3', x: 685, y: 490, w: 155, direction: -1, speed: 70 }
      ],
      obstacles: [],
      stoppers: [{ x: 84, y: 380, w: 16, h: 50 }],
      inkZones: [],
      cargo: [
        { id: 'orb1', kind: 'orb', x: 130, y: 416, w: 26, h: 26, required: true }
      ],
      destinations: [
        { id: 'd1', x: 1030, y: 460, w: 80, h: 60, label: 'Sanctum' }
      ],
      depots: [],
      winCondition: { socketIds: ['s1', 's2', 's3'], deliveries: 1 }
    },

    // LEVEL 9: Introduce limited construction materials (collect Depot first!)
    {
      id: 9,
      roman: 'IX',
      title: 'Scarcity of Brass',
      subtitle: 'Salvage Supplies Before Final Construction',
      objective: 'Build Bridge 1, reverse the conveyor at Activation 3 to raid the Depot, then build Bridge 2.',
      parTimeSec: 80,
      star2Score: 1300,
      star3Score: 1680,
      resources: { seals: 2, energy: 6, brass: 1, material: 1, ink: 2 },
      theodolites: [
        { id: 't1', name: 'Instrument I', x: 250, y: 240, initialAngle: 35, minAngle: -50, maxAngle: 80 }
      ],
      platforms: [
        { x: 80, y: 470, w: 290, h: 180, label: 'Quarry' },
        { x: 490, y: 470, w: 280, h: 180, label: 'Depot Isle' },
        { x: 890, y: 470, w: 240, h: 180, label: 'Citadel' }
      ],
      sockets: [
        {
          id: 's1',
          x: 504,
          y: 464,
          bridgeStartX: 362,
          bridgeStartY: 464,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 0 }
        },
        {
          id: 's2',
          x: 904,
          y: 464,
          bridgeStartX: 762,
          bridgeStartY: 464,
          cost: { seals: 1, energy: 1, brass: 2, material: 2, ink: 1 }
        }
      ],
      seals: [
        { id: 'seal1', x: 540, y: 220, cost: { energy: 1 } },
        { id: 'seal2', x: 760, y: 250, cost: { energy: 1 } }
      ],
      conveyors: [
        // Crate starts held on left (-1); Activation 3 sends it RIGHT (+1) across Bridge 1, Depot, and Bridge 2!
        { id: 'c1', x: 110, y: 470, w: 248, direction: -1, speed: 78 },
        // Center conveyor starts moving LEFT (-1), so at Activation 3 it also becomes RIGHT (+1)!
        { id: 'c2', x: 510, y: 470, w: 248, direction: -1, speed: 78 }
      ],
      obstacles: [],
      stoppers: [{ x: 86, y: 420, w: 18, h: 50 }],
      inkZones: [],
      cargo: [
        { id: 'mat1', kind: 'material_crate', x: 190, y: 456, required: true }
      ],
      destinations: [
        { id: 'd1', x: 920, y: 410, w: 84, h: 60, label: 'Citadel' }
      ],
      depots: [
        { id: 'dep1', x: 615, y: 422, w: 50, h: 48, grant: { seals: 1, brass: 2, material: 2, energy: 2 } }
      ],
      winCondition: { socketIds: ['s1', 's2'], deliveries: 1 }
    },

    // LEVEL 10: Combine ink fading and conveyor reversals
    {
      id: 10,
      roman: 'X',
      title: 'Ink & Inversion',
      subtitle: 'Preserve Marginalia Through the 3rd Turn',
      objective: 'Keep both Ink Zones alive, build the viaduct, and reverse the conveyor at Activation 3.',
      parTimeSec: 80,
      star2Score: 1350,
      star3Score: 1750,
      resources: { seals: 2, energy: 6, brass: 2, material: 2, ink: 7 },
      theodolites: [
        { id: 't1', name: 'Instrument I', x: 220, y: 250, initialAngle: 25, minAngle: -55, maxAngle: 80 }
      ],
      platforms: [
        { x: 80, y: 480, w: 260, h: 170, label: 'Vault' },
        { x: 520, y: 480, w: 460, h: 170, label: 'Scriptorium' }
      ],
      sockets: [
        {
          id: 's1',
          x: 534,
          y: 474,
          bridgeStartX: 332,
          bridgeStartY: 474,
          inkZoneId: 'ink1',
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        }
      ],
      seals: [
        { id: 'seal1', x: 680, y: 230, inkZoneId: 'ink2', cost: { energy: 1 } },
        { id: 'seal2', x: 870, y: 290, cost: { energy: 1 } }
      ],
      conveyors: [
        { id: 'c1', x: 540, y: 480, w: 405, direction: 1, speed: 84 }
      ],
      obstacles: [],
      stoppers: [{ x: 950, y: 430, w: 20, h: 50 }],
      inkZones: [
        { id: 'ink1', name: 'Bridge Sigil', x: 475, y: 390, w: 135, h: 120, initialInk: 65, fadeRate: 3.4, restoreCost: { ink: 2 } },
        { id: 'ink2', name: 'Seal Sigil', x: 615, y: 175, w: 130, h: 115, initialInk: 55, fadeRate: 3.2, restoreCost: { ink: 2 } }
      ],
      cargo: [
        { id: 'crate1', kind: 'seal_crate', x: 850, y: 466, required: true }
      ],
      destinations: [
        { id: 'd1', x: 225, y: 420, w: 88, h: 60, label: 'Vault' }
      ],
      depots: [],
      winCondition: { viaducts: 1, deliveries: 1 }
    },

    // LEVEL 11: Introduce multiple theodolite mechanisms
    {
      id: 11,
      roman: 'XI',
      title: 'Twin Astrolabes',
      subtitle: 'Operate Two Theodolites Around a Monolith',
      objective: 'Switch between Instrument I & II to bridge both sides of the Monolith and reverse the track.',
      parTimeSec: 85,
      star2Score: 1400,
      star3Score: 1800,
      resources: { seals: 3, energy: 6, brass: 3, material: 3, ink: 4 },
      theodolites: [
        { id: 't1', name: 'Instrument I (West)', x: 200, y: 290, initialAngle: 15, minAngle: -60, maxAngle: 80 },
        { id: 't2', name: 'Instrument II (East)', x: 980, y: 290, initialAngle: 165, minAngle: 100, maxAngle: 240 }
      ],
      platforms: [
        { x: 70, y: 480, w: 250, h: 170, label: 'West Keep' },
        { x: 460, y: 480, w: 280, h: 170, label: 'Central Pier' },
        { x: 880, y: 480, w: 250, h: 170, label: 'East Keep' }
      ],
      obstacles: [
        { id: 'obs1', x: 575, y: 140, w: 50, h: 250, label: 'Monolith' }
      ],
      sockets: [
        {
          id: 's1',
          x: 472,
          y: 474,
          bridgeStartX: 312,
          bridgeStartY: 474,
          allowedTheodoliteId: 't1',
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        },
        {
          id: 's2',
          x: 728,
          y: 474,
          bridgeStartX: 888,
          bridgeStartY: 474,
          allowedTheodoliteId: 't2',
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        }
      ],
      seals: [
        { id: 'seal1', x: 780, y: 210, allowedTheodoliteId: 't2', cost: { energy: 1 } }
      ],
      conveyors: [
        // Central conveyor starts LEFT (-1) toward West Keep? Let's hold on West Keep (+1? Wait: put crate on West Keep -1, or Central Pier -1 against West Keep?).
        // Let's hold crate on Central Pier moving LEFT (-1) against a left stopper? No, if Bridge 1 is built first, LEFT goes across Bridge 1!
        // Put crate on West Keep conveyor moving LEFT (-1) safely against left stopper; Activation 3 (after s1 + s2 + seal1) flips all conveyors RIGHT (+1) across Bridge 1, Central Pier, and Bridge 2 to East Keep!
        { id: 'c1', x: 100, y: 480, w: 210, direction: -1, speed: 84 },
        { id: 'c2', x: 475, y: 480, w: 250, direction: -1, speed: 84 }
      ],
      stoppers: [{ x: 76, y: 430, w: 18, h: 50 }],
      inkZones: [],
      cargo: [
        { id: 'crate1', kind: 'seal_crate', x: 170, y: 466, required: true }
      ],
      destinations: [
        { id: 'd1', x: 905, y: 420, w: 84, h: 60, label: 'East Keep' }
      ],
      depots: [],
      winCondition: { socketIds: ['s1', 's2'], deliveries: 1 }
    },

    // LEVEL 12: Construct multiple laser viaducts around obstacles
    {
      id: 12,
      roman: 'XII',
      title: 'The Grand Arcade',
      subtitle: 'Thread Sightlines Past Stone Pillars',
      objective: 'Thread 3 laser viaducts around the stone pillars to deliver the Golden Orb.',
      parTimeSec: 85,
      star2Score: 1450,
      star3Score: 1850,
      resources: { seals: 4, energy: 6, brass: 4, material: 4, ink: 4 },
      theodolites: [
        { id: 't1', name: 'West Scope', x: 160, y: 240, initialAngle: 20, minAngle: -50, maxAngle: 80 },
        { id: 't2', name: 'East Scope', x: 1030, y: 240, initialAngle: 160, minAngle: 100, maxAngle: 230 }
      ],
      platforms: [
        { x: 70, y: 440, w: 210, h: 210, label: 'Arch I' },
        { x: 370, y: 470, w: 170, h: 180, label: 'Arch II' },
        { x: 640, y: 500, w: 170, h: 150, label: 'Arch III' },
        { x: 910, y: 530, w: 220, h: 120, label: 'Sanctum' }
      ],
      obstacles: [
        { id: 'obs1', x: 320, y: 150, w: 36, h: 155 },
        { id: 'obs2', x: 760, y: 160, w: 36, h: 195 }
      ],
      sockets: [
        {
          id: 's1',
          x: 382,
          y: 464,
          bridgeStartX: 272,
          bridgeStartY: 434,
          allowedTheodoliteId: 't1',
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        },
        {
          id: 's2',
          x: 652,
          y: 494,
          bridgeStartX: 532,
          bridgeStartY: 464,
          allowedTheodoliteId: 't1',
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        },
        {
          id: 's3',
          x: 800,
          y: 494,
          bridgeStartX: 918,
          bridgeStartY: 524,
          allowedTheodoliteId: 't2',
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        }
      ],
      seals: [],
      conveyors: [
        // Starts LEFT (-1) safely against stopper; Activation 3 (after 3rd bridge) reverses RIGHT (+1)!
        { id: 'c1', x: 95, y: 440, w: 175, direction: -1, speed: 72 },
        { id: 'c2', x: 385, y: 470, w: 145, direction: -1, speed: 72 },
        { id: 'c3', x: 655, y: 500, w: 145, direction: -1, speed: 72 }
      ],
      stoppers: [{ x: 74, y: 390, w: 16, h: 50 }],
      inkZones: [],
      cargo: [
        { id: 'orb1', kind: 'orb', x: 118, y: 426, w: 26, h: 26, required: true }
      ],
      destinations: [
        { id: 'd1', x: 1000, y: 470, w: 80, h: 60, label: 'Sanctum' }
      ],
      depots: [],
      winCondition: { socketIds: ['s1', 's2', 's3'], deliveries: 1 }
    },

    // LEVEL 13: Solve complex resource transportation puzzle (opposing two-tier conveyors)
    {
      id: 13,
      roman: 'XIII',
      title: "Alchemist's Transit",
      subtitle: 'Opposing Two-Tier Conveyor Inversion',
      objective: 'Build both bridges, then trigger Activation 3 so the crate drops from Upper Track to Lower Track.',
      parTimeSec: 90,
      star2Score: 1500,
      star3Score: 1950,
      resources: { seals: 3, energy: 7, brass: 3, material: 3, ink: 3 },
      theodolites: [
        { id: 't1', name: 'High Scope', x: 240, y: 170, initialAngle: 20, minAngle: -30, maxAngle: 80 }
      ],
      platforms: [
        { x: 90, y: 300, w: 320, h: 36, label: 'Upper Loft' },
        { x: 560, y: 300, w: 220, h: 36, label: 'Drop Chute' },
        { x: 460, y: 500, w: 460, h: 150, label: 'Lower Deck' },
        { x: 90, y: 500, w: 250, h: 150, label: 'Alchemist Vault' }
      ],
      sockets: [
        // Upper Viaduct: Upper Loft -> Drop Chute (where crate drops off the right edge of Drop Chute onto Lower Deck!)
        {
          id: 's1',
          x: 572,
          y: 294,
          bridgeStartX: 402,
          bridgeStartY: 294,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        },
        // Lower Viaduct: Lower Deck -> Alchemist Vault
        {
          id: 's2',
          x: 332,
          y: 494,
          bridgeStartX: 468,
          bridgeStartY: 494,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        }
      ],
      seals: [
        { id: 'seal1', x: 920, y: 200, cost: { energy: 1 } }
      ],
      conveyors: [
        // Upper starts LEFT (-1) safely against stopper; Activation 3 flips RIGHT (+1) across s1!
        { id: 'c_up', x: 120, y: 300, w: 280, direction: -1, speed: 84 },
        // Drop chute pushes RIGHT (+1) off the edge? Wait: at Activation 3 it would become LEFT (-1)!
        // So Drop Chute starts LEFT (-1), and at Activation 3 it becomes RIGHT (+1) to push off the edge onto Lower Deck!
        { id: 'c_chute', x: 570, y: 300, w: 205, direction: -1, speed: 86 },
        // Lower Deck starts RIGHT (+1); at Activation 3 it becomes LEFT (-1) carrying dropped crate across s2 to Vault!
        { id: 'c_low', x: 475, y: 500, w: 425, direction: 1, speed: 86 }
      ],
      obstacles: [],
      stoppers: [
        { x: 96, y: 250, w: 18, h: 50 },
        { x: 895, y: 450, w: 20, h: 50 }
      ],
      inkZones: [],
      cargo: [
        { id: 'crate1', kind: 'ink_vial', x: 200, y: 286, required: true }
      ],
      destinations: [
        { id: 'd1', x: 225, y: 440, w: 88, h: 60, label: 'Vault' }
      ],
      depots: [],
      winCondition: { socketIds: ['s1', 's2'], deliveries: 1 }
    },

    // LEVEL 14: Complete a timed engineering challenge
    {
      id: 14,
      roman: 'XIV',
      title: 'Hourglass of the Scribe',
      subtitle: 'Timed Manuscript Engineering Challenge',
      objective: 'Complete both viaducts and deliver the Golden Seal before the 75s hourglass expires!',
      parTimeSec: 55,
      timeLimitSec: 75,
      star2Score: 1500,
      star3Score: 1950,
      resources: { seals: 3, energy: 6, brass: 3, material: 3, ink: 6 },
      theodolites: [
        { id: 't1', name: 'Instrument I', x: 240, y: 240, initialAngle: 25, minAngle: -50, maxAngle: 80 }
      ],
      platforms: [
        { x: 80, y: 470, w: 260, h: 180, label: 'Start Pier' },
        { x: 470, y: 470, w: 240, h: 180, label: 'Mid Pier' },
        { x: 830, y: 470, w: 270, h: 180, label: 'Hourglass Altar' }
      ],
      sockets: [
        {
          id: 's1',
          x: 484,
          y: 464,
          bridgeStartX: 332,
          bridgeStartY: 464,
          inkZoneId: 'ink1',
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        },
        {
          id: 's2',
          x: 844,
          y: 464,
          bridgeStartX: 702,
          bridgeStartY: 464,
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        }
      ],
      seals: [
        { id: 'seal1', x: 650, y: 210, cost: { energy: 1 } }
      ],
      conveyors: [
        { id: 'c1', x: 110, y: 470, w: 222, direction: -1, speed: 94 },
        { id: 'c2', x: 485, y: 470, w: 216, direction: -1, speed: 94 }
      ],
      obstacles: [],
      stoppers: [{ x: 86, y: 420, w: 18, h: 50 }],
      inkZones: [
        { id: 'ink1', name: 'Altar Sigil', x: 430, y: 390, w: 130, h: 115, initialInk: 60, fadeRate: 3.6, restoreCost: { ink: 2 } }
      ],
      cargo: [
        { id: 'crate1', kind: 'seal_crate', x: 175, y: 456, required: true }
      ],
      destinations: [
        { id: 'd1', x: 865, y: 410, w: 84, h: 60, label: 'Altar' }
      ],
      depots: [],
      winCondition: { socketIds: ['s1', 's2'], deliveries: 1 }
    },

    // LEVEL 15: Ultimate manuscript engineering puzzle
    {
      id: 15,
      roman: 'XV',
      title: 'Codex Theodolite Ultima',
      subtitle: 'Masterwork of Brass, Laser & Ink',
      objective: 'Use Twin Astrolabes, safeguard Ink Zones, raid the Depot, and complete both deliveries across 2 reversal cycles.',
      parTimeSec: 115,
      star2Score: 1900,
      star3Score: 2450,
      resources: { seals: 3, energy: 9, brass: 2, material: 2, ink: 8 },
      theodolites: [
        { id: 't1', name: 'West Theodolite', x: 170, y: 230, initialAngle: 20, minAngle: -50, maxAngle: 80 },
        { id: 't2', name: 'East Theodolite', x: 1010, y: 230, initialAngle: 160, minAngle: 100, maxAngle: 230 }
      ],
      platforms: [
        { x: 70, y: 460, w: 250, h: 190, label: 'West Guild' },
        { x: 430, y: 480, w: 300, h: 170, label: 'Central Foundry' },
        { x: 860, y: 480, w: 260, h: 170, label: 'Grand Cathedral' },
        { x: 440, y: 270, w: 260, h: 32, label: 'Sky Gallery' }
      ],
      obstacles: [
        { id: 'obs1', x: 560, y: 100, w: 42, h: 145 }
      ],
      sockets: [
        // Bridge 1: West Guild (y:460) -> Central Foundry (y:480) gentle downhill prevents backflow!
        {
          id: 's1',
          x: 444,
          y: 474,
          bridgeStartX: 312,
          bridgeStartY: 454,
          allowedTheodoliteId: 't1',
          inkZoneId: 'ink1',
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 1 }
        },
        // Bridge 2: Sky Gallery -> East/Cathedral drop? Let's link Central Foundry -> Grand Cathedral (accessible by t2, costs 2 brass/mat -> needs Depot!)
        {
          id: 's2',
          x: 718,
          y: 474,
          bridgeStartX: 868,
          bridgeStartY: 474,
          allowedTheodoliteId: 't2',
          inkZoneId: 'ink2',
          cost: { seals: 1, energy: 1, brass: 2, material: 2, ink: 1 }
        },
        // Bridge 3: Sky Gallery -> Grand Cathedral upper viaduct (accessible by t2, costs 1 each)
        {
          id: 's3',
          x: 692,
          y: 264,
          bridgeStartX: 878,
          bridgeStartY: 474,
          allowedTheodoliteId: 't2',
          cost: { seals: 1, energy: 1, brass: 1, material: 1, ink: 0 }
        }
      ],
      seals: [
        { id: 'seal_w', x: 350, y: 170, allowedTheodoliteId: 't1', cost: { energy: 1 } },
        { id: 'seal_e', x: 830, y: 170, allowedTheodoliteId: 't2', cost: { energy: 1 } }
      ],
      conveyors: [
        // West Guild conveyor starts LEFT (-1); Act 3 reverses RIGHT (+1) across downhill s1!
        { id: 'c_w', x: 96, y: 460, w: 215, direction: -1, speed: 84 },
        // Central Foundry conveyor starts RIGHT (+1); Act 3 reverses LEFT (-1, holding crate safely at s1 foot!); Act 6 reverses RIGHT (+1) across s2!
        { id: 'c_m', x: 446, y: 480, w: 270, direction: 1, speed: 84 },
        // Sky Gallery conveyor starts LEFT (-1); Act 3 reverses RIGHT (+1) through Depot and down sloped s3 to Cathedral!
        { id: 'c_sky', x: 465, y: 270, w: 225, direction: -1, speed: 80 }
      ],
      stoppers: [
        { x: 74, y: 410, w: 18, h: 50 },
        { x: 442, y: 225, w: 16, h: 45 }
      ],
      inkZones: [
        { id: 'ink1', name: 'Foundry Sigil', x: 390, y: 395, w: 120, h: 115, initialInk: 70, fadeRate: 2.2, restoreCost: { ink: 2 } },
        { id: 'ink2', name: 'Cathedral Sigil', x: 665, y: 395, w: 125, h: 115, initialInk: 65, fadeRate: 2.0, restoreCost: { ink: 2 } }
      ],
      cargo: [
        { id: 'crate_low', kind: 'material_crate', x: 160, y: 446, required: true },
        { id: 'orb_sky', kind: 'orb', x: 525, y: 256, w: 26, h: 26, required: true }
      ],
      destinations: [
        { id: 'd1', x: 890, y: 420, w: 96, h: 60, label: 'Cathedral' }
      ],
      depots: [
        { id: 'dep1', x: 615, y: 222, w: 48, h: 48, grant: { seals: 1, brass: 2, material: 2, energy: 3, ink: 2 } }
      ],
      winCondition: { socketIds: ['s1', 's2', 's3'], deliveries: 2 }
    }
  ];

  root.Chronicle = root.Chronicle || {};
  root.Chronicle.Levels = LEVELS;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LEVELS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
