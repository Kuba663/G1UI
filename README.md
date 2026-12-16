UI for programming the Unitree G1
=================================

![Screenshot](/docs/ss.png)

This will be a graphical programming system for the Unitree G1 robot.

## Dependencies

Dart and Node.js

## Build instructions

```
cd fe
npm run reset
```

## TODO

- [x] Flow Graph Editor
- [ ] Project tree
  - [x] Tree view
  - [x] Sidebar
  - [x] Sidebar project creation buttons
  - [ ] Context menu
  - [ ] Deletion buttons
- [ ] Functions
  - [x] Function creation
  - [x] Inputs and outputs
  - [ ] Deletion
  - [ ] A better way to handle parameters
- [ ] FSM Editor
- [ ] Fuzzy Inference System Editor
- [ ] Interfacing with Mujoco
  - [ ] Streaming from Mujoco
  - [ ] Sending data to Mujoco
- [ ] Saving programs
  - [x] To local storage (as JSON)
  - [ ] To Racket
  - [ ] To C++ (might be OOS)