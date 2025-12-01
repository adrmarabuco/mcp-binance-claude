// Binance API client with authentication support

import axios, { AxiosError, AxiosInstance } from "axios";
import crypto from "crypto";
import { BINANCE_BASE_URL, BINANCE_DATA_URL } from "../constants.js";

export class BinanceClient {
  private apiKey: string | undefined;
  private apiSecret: string | undefined;
  private axiosInstance: AxiosInstance;

  constructor(apiKey?: string, apiSecret?: string) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;

    this.axiosInstance = axios.create({
      timeout: 10000,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      }
    });
  }

  /**
   * Generate HMAC SHA256 signature for signed endpoints
   */
  private createSignature(queryString: string): string {
    if (!this.apiSecret) {
      throw new Error("API secret is required for signed endpoints");
    }
    return crypto
      .createHmac("sha256", this.apiSecret)
      .update(queryString)
      .digest("hex");
  }

  /**
   * Make a request to Binance API
   */
  async request<T>(
    endpoint: string,
    params: Record<string, unknown> = {},
    signed: boolean = false,
    useDataEndpoint: boolean = false
  ): Promise<T> {
    try {
      const baseUrl = useDataEndpoint ? BINANCE_DATA_URL : BINANCE_BASE_URL;
      
      // Build query string
      const queryParams = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      }

      // Add timestamp for signed requests
      if (signed) {
        queryParams.append("timestamp", Date.now().toString());
      }

      const queryString = queryParams.toString();

      // Add signature for signed requests
      let finalQueryString = queryString;
      if (signed) {
        const signature = this.createSignature(queryString);
        finalQueryString = `${queryString}&signature=${signature}`;
      }

      const url = `${baseUrl}${endpoint}${finalQueryString ? `?${finalQueryString}` : ""}`;

      const headers: Record<string, string> = {};
      if (this.apiKey) {
        headers["X-MBX-APIKEY"] = this.apiKey;
      }

      const response = await this.axiosInstance.get<T>(url, { headers });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<{ code: number; msg: string }>;
        if (axiosError.response?.data) {
          throw new Error(
            `Binance API Error (${axiosError.response.data.code}): ${axiosError.response.data.msg}`
          );
        }
        throw new Error(`HTTP Error: ${axiosError.message}`);
      }
      throw error;
    }
  }

  /**
   * Make a POST request to Binance API (for trading endpoints)
   */
  async postRequest<T>(
    endpoint: string,
    params: Record<string, unknown> = {},
    signed: boolean = true
  ): Promise<T> {
    try {
      // Build query string
      const queryParams = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      }

      // Add timestamp for signed requests
      if (signed) {
        queryParams.append("timestamp", Date.now().toString());
      }

      const queryString = queryParams.toString();

      // Add signature for signed requests
      let finalQueryString = queryString;
      if (signed) {
        const signature = this.createSignature(queryString);
        finalQueryString = `${queryString}&signature=${signature}`;
      }

      const url = `${BINANCE_BASE_URL}${endpoint}?${finalQueryString}`;

      const headers: Record<string, string> = {
        "Content-Type": "application/x-www-form-urlencoded"
      };
      if (this.apiKey) {
        headers["X-MBX-APIKEY"] = this.apiKey;
      }

      const response = await this.axiosInstance.post<T>(url, null, { headers });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<{ code: number; msg: string }>;
        if (axiosError.response?.data) {
          throw new Error(
            `Binance API Error (${axiosError.response.data.code}): ${axiosError.response.data.msg}`
          );
        }
        throw new Error(`HTTP Error: ${axiosError.message}`);
      }
      throw error;
    }
  }

  /**
   * DELETE request for order cancellation
   */
  async deleteRequest<T>(
    endpoint: string,
    params: Record<string, unknown> = {},
    signed: boolean = true
  ): Promise<T> {
    try {
      const queryParams = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      }

      if (signed) {
        queryParams.append("timestamp", Date.now().toString());
      }

      const queryString = queryParams.toString();

      let finalQueryString = queryString;
      if (signed) {
        const signature = this.createSignature(queryString);
        finalQueryString = `${queryString}&signature=${signature}`;
      }

      const url = `${BINANCE_BASE_URL}${endpoint}?${finalQueryString}`;

      const headers: Record<string, string> = {};
      if (this.apiKey) {
        headers["X-MBX-APIKEY"] = this.apiKey;
      }

      const response = await this.axiosInstance.delete<T>(url, { headers });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<{ code: number; msg: string }>;
        if (axiosError.response?.data) {
          throw new Error(
            `Binance API Error (${axiosError.response.data.code}): ${axiosError.response.data.msg}`
          );
        }
        throw new Error(`HTTP Error: ${axiosError.message}`);
      }
      throw error;
    }
  }
}
