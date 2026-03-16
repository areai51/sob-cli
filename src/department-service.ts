import { Command } from 'commander';
import chalk from 'chalk';
const Table = require('cli-table3');
import { APIClient, Dataset, APIResponse } from './api-client';

export class DepartmentService {
  constructor(private apiClient: APIClient) {}

  async listDepartments(): Promise<void> {
    const data = await this.apiClient.getFullIndex();
    
    const table = new Table({
      head: [chalk.cyan('ID'), chalk.cyan('Department'), chalk.cyan('Category'), chalk.cyan('Coverage')],
      colWidths: [15, 30, 15, 25],
      style: {
        head: [],
        border: []
      }
    });

    data.datasets
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach(dataset => {
        const category = this.getPillarLabel(dataset.pillar);
        table.push([
          chalk.yellow(dataset.id),
          dataset.name,
          category,
          dataset.coverage
        ]);
      });

    console.log(table.toString());
    
    // Add footer with total count
    console.log(chalk.gray(`\nFound ${data.datasets.length} departments/datasets\n`));
  }

  async getDepartmentInfo(departmentId: string): Promise<void> {
    const data = await this.apiClient.getFullIndex();
    const dataset = data.datasets.find(d => d.id.toLowerCase() === departmentId.toLowerCase());

    if (!dataset) {
      throw new Error(`Department "${departmentId}" not found. Use 'britain-cli list' to see available departments.`);
    }

    console.log(chalk.blue.bold(`\n📊 ${dataset.name}\n`));
    
    const info = new Table({
      head: [chalk.cyan('Field'), chalk.cyan('Value')],
      colWidths: [20, 60],
      style: {
        head: [],
        border: []
      }
    });

    info.push(
      ['ID', chalk.yellow(dataset.id)],
      ['Description', dataset.description],
      ['Source', dataset.source],
      ['Coverage', dataset.coverage],
      ['Frequency', dataset.frequency],
      ['Category', this.getPillarLabel(dataset.pillar)],
      ['API URL', chalk.gray(`${this.apiClient['baseUrl']}${dataset.url}`)]
    );

    console.log(info.toString());

    // Try to get sample data if available
    try {
      console.log(chalk.blue.bold('\n📋 Sample Data Preview:\n'));
      const sampleData = await this.apiClient.getDataset(dataset.id);
      this.displaySampleData(sampleData, dataset.id);
    } catch (error) {
      console.log(chalk.yellow('\n⚠️  Could not fetch sample data (API might be unavailable or dataset empty)'));
    }
  }

  async searchDepartments(keyword: string): Promise<void> {
    const data = await this.apiClient.getFullIndex();
    const keywordLower = keyword.toLowerCase();
    
    const results = data.datasets.filter(dataset => 
      dataset.name.toLowerCase().includes(keywordLower) ||
      dataset.description.toLowerCase().includes(keywordLower) ||
      dataset.id.toLowerCase().includes(keywordLower) ||
      dataset.pillar.toLowerCase().includes(keywordLower)
    );

    if (results.length === 0) {
      console.log(chalk.yellow(`No departments found matching "${keyword}"`));
      return;
    }

    const table = new Table({
      head: [chalk.cyan('ID'), chalk.cyan('Department'), chalk.cyan('Relevance')],
      colWidths: [15, 40, 25],
      style: {
        head: [],
        border: []
      }
    });

    results
      .sort((a, b) => {
        // Sort by relevance (exact matches first)
        const aExact = a.id.toLowerCase() === keywordLower || a.name.toLowerCase() === keywordLower;
        const bExact = b.id.toLowerCase() === keywordLower || b.name.toLowerCase() === keywordLower;
        if (aExact && !bExact) return -1;
        if (!aExact && bExact) return 1;
        return 0;
      })
      .forEach(dataset => {
        const relevance = this.calculateRelevance(dataset, keywordLower);
        table.push([
          chalk.yellow(dataset.id),
          dataset.name,
          relevance
        ]);
      });

    console.log(table.toString());
    console.log(chalk.gray(`\nFound ${results.length} matching departments\n`));
  }

  async showStatistics(): Promise<void> {
    const data = await this.apiClient.getFullIndex();
    
    console.log(chalk.blue.bold('\n📈 State of Britain API Statistics:\n'));

    const stats = new Table({
      head: [chalk.cyan('Metric'), chalk.cyan('Value')],
      colWidths: [30, 50],
      style: {
        head: [],
        border: []
      }
    });

    // Total datasets
    stats.push(['Total Datasets', chalk.yellow(data.datasets.length.toString())]);

    // By category
    const categories = this.groupByPillar(data.datasets);
    stats.push(['Categories', Object.keys(categories).map(cat => `${cat}: ${categories[cat].length}`).join(', ')]);

    // Coverage ranges
    const coverageRanges = this.getCoverageRanges(data.datasets);
    stats.push(['Coverage Periods', coverageRanges.join(', ')]);

    // Frequencies
    const frequencies = this.groupByFrequency(data.datasets);
    stats.push(['Update Frequencies', Object.entries(frequencies).map(([freq, count]) => `${freq}: ${count}`).join(', ')]);

    console.log(stats.toString());

    // Show API info
    console.log(chalk.blue.bold('\nℹ️  API Information:\n'));
    const apiInfo = new Table({
      head: [chalk.cyan('Field'), chalk.cyan('Value')],
      colWidths: [20, 60],
      style: {
        head: [],
        border: []
      }
    });

    apiInfo.push(
      ['Name', data.name],
      ['Description', data.description],
      ['Homepage', chalk.blue(data.homepage)],
      ['License', data.license],
      ['Last Updated', data.updated],
      ['Attribution', data.attribution]
    );

    console.log(apiInfo.toString());
  }

  private getPillarLabel(pillar: string): string {
    const labels: Record<string, string> = {
      'state': '🏛️ State',
      'foundations': '🏗️ Foundations',
      'people': '👥 People',
      'business': '💼 Business'
    };
    return labels[pillar] || pillar;
  }

  private calculateRelevance(dataset: Dataset, keyword: string): string {
    const exactMatch = dataset.id.toLowerCase() === keyword || dataset.name.toLowerCase() === keyword;
    return exactMatch ? chalk.green('Exact Match') : chalk.gray('Partial Match');
  }

  private groupByPillar(datasets: Dataset[]): Record<string, Dataset[]> {
    return datasets.reduce((acc, dataset) => {
      acc[dataset.pillar] = acc[dataset.pillar] || [];
      acc[dataset.pillar].push(dataset);
      return acc;
    }, {} as Record<string, Dataset[]>);
  }

  private groupByFrequency(datasets: Dataset[]): Record<string, number> {
    return datasets.reduce((acc, dataset) => {
      acc[dataset.frequency] = (acc[dataset.frequency] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  private getCoverageRanges(datasets: Dataset[]): string[] {
    const ranges = new Set(datasets.map(d => d.coverage.split('–')[0].trim()));
    return Array.from(ranges).sort();
  }

  private displaySampleData(data: any, datasetId: string): void {
    if (Array.isArray(data) && data.length > 0) {
      const sample = data[0];
      const keys = Object.keys(sample).slice(0, 5); // Show first 5 keys
      
      const sampleTable = new Table({
        head: [chalk.cyan('Field'), chalk.cyan('Sample Value')],
        colWidths: [25, 40],
        style: {
          head: [],
          border: []
        }
      });

      keys.forEach(key => {
        const value = sample[key];
        const displayValue = typeof value === 'object' ? JSON.stringify(value).substring(0, 50) + '...' : String(value);
        sampleTable.push([key, displayValue]);
      });

      console.log(sampleTable.toString());
      
      if (Object.keys(sample).length > 5) {
        console.log(chalk.yellow(`... and ${Object.keys(sample).length - 5} more fields`));
      }
    } else if (typeof data === 'object' && data !== null) {
      const keys = Object.keys(data).slice(0, 5);
      const sampleTable = new Table({
        head: [chalk.cyan('Field'), chalk.cyan('Value')],
        colWidths: [25, 40],
        style: {
          head: [],
          border: []
        }
      });

      keys.forEach(key => {
        const value = data[key];
        const displayValue = typeof value === 'object' ? JSON.stringify(value).substring(0, 50) + '...' : String(value);
        sampleTable.push([key, displayValue]);
      });

      console.log(sampleTable.toString());
    } else {
      console.log(chalk.gray(JSON.stringify(data, null, 2)));
    }
  }
}