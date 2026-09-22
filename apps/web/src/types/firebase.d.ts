declare module 'firebase/app' {
  export function initializeApp(config: any, name?: string): any
  export function getApps(): any[]
  export function getApp(): any
}

declare module 'firebase/storage' {
  export function getStorage(app?: any): any
  export function ref(storage: any, path: string): any
  export function uploadBytesResumable(ref: any, data: any, metadata?: any): any
  export function getDownloadURL(ref: any): Promise<string>
}

declare module 'firebase/auth' {
  export function getAuth(app?: any): any
  export function signInAnonymously(auth: any): Promise<any>
}
