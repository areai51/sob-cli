import axios from 'axios';

export interface Dataset {
  id: string;
  name: string;
  description: string;
  url: string;
  source: string;
  coverage: string;
  frequency: string;
  pillar: string;
}

export interface APIResponse {
  name: string;
  description: string;
  homepage: string;
  license: string;
  updated: string;
  attribution: string;
  datasets: Dataset[];
}

export class APIClient {
  private readonly baseUrl = 'https://stateofbritain.github.io/api';
  private axios = axios.create({
    baseURL: this.baseUrl,
    timeout: 10000,
  });

  async getIndex(): Promise<APIResponse> {
    try {
      const response = await this.axios.get<APIResponse>('/index.json');
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Failed to fetch API index: ${error.message}`);
      }
      throw error;
    }
  }

  async getDataset(id: string): Promise<any> {
    try {
      const response = await this.axios.get(`/data/${id}.json`);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Failed to fetch dataset ${id}: ${error.message}`);
      }
      throw error;
    }
  }

  async getFullIndex(): Promise<APIResponse> {
    return this.getIndex();
  }
}