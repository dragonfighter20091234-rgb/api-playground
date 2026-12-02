export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
export type HeaderRow = { id: string; key: string; value: string; enabled: boolean }
export type ApiRequest = { id: string; name: string; method: HttpMethod; path: string; headers: HeaderRow[]; body: string }
export type ApiResponse = { status: number; statusText: string; duration: number; size: number; body: string; headers: Record<string, string> }
export type HistoryEntry = { id: string; name: string; method: HttpMethod; path: string; status: number; duration: number; ranAt: string }

