export interface ApiSuccessResponse<T> {
  statusCode: number;
  message: string;
  data: T | null;
  timestamp: string;
  path: string;
}
