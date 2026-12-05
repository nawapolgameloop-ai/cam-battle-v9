// UI guard only; the browser cannot attest camera readiness to the server.
export function teamCameraAllowed({cameraReady,connected,working,settingsOpen,active,hidden}){return !!(cameraReady&&connected&&!working&&!settingsOpen&&active&&!hidden);}
