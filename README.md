# Industrial Robot Arm Simulator

Browser-based 3D robot arm simulator with an industrial control panel UI.

## Stack

- Vite (vanilla JavaScript)
- Three.js for 3D rendering and camera controls
- CSS Grid/Flexbox for control panel layout

## Run locally

```bash
npm install
npm run dev
```

Then open the local URL from Vite in your browser.

## Included functionality

- Dark industrial dashboard UI with status bar, side panels, and bottom timeline controls.
- Articulated 3D robot arm (base yaw + shoulder + elbow joints) with animated gripper.
- Pick-and-place auto demo loop moving orange cubes between pickup and drop zones.
- Manual mode via sliders that directly override joint angles.
- Real-time joint angle gauges, velocity metrics, force waveform graph, system log, and task queue.
- Orbit camera controls (drag to rotate, scroll to zoom).
