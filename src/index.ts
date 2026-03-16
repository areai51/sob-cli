#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { APIClient } from './api-client';
import { DepartmentService } from './department-service';

const program = new Command();
const apiClient = new APIClient();
const departmentService = new DepartmentService(apiClient);

program
  .name('britain-cli')
  .description('CLI to query Great Britain departments datasets from State of Britain API')
  .version('1.0.0');

// List all available departments/datasets
program
  .command('list')
  .description('List all available departments and datasets')
  .action(async () => {
    try {
      console.log(chalk.blue.bold('\n🏛️  Available Great Britain Departments & Datasets:\n'));
      await departmentService.listDepartments();
    } catch (error) {
      console.error(chalk.red('Error fetching departments:'), (error as Error).message);
      process.exit(1);
    }
  });

// Get details about a specific department
program
  .command('info <department>')
  .description('Get detailed information about a specific department')
  .action(async (department) => {
    try {
      await departmentService.getDepartmentInfo(department);
    } catch (error) {
      console.error(chalk.red('Error fetching department info:'), (error as Error).message);
      process.exit(1);
    }
  });

// Search departments by keyword
program
  .command('search <keyword>')
  .description('Search departments by keyword')
  .action(async (keyword) => {
    try {
      console.log(chalk.blue.bold(`\n🔍 Searching for departments matching "${keyword}":\n`));
      await departmentService.searchDepartments(keyword);
    } catch (error) {
      console.error(chalk.red('Error searching departments:'), (error as Error).message);
      process.exit(1);
    }
  });

// Show statistics about available data
program
  .command('stats')
  .description('Show statistics about available datasets')
  .action(async () => {
    try {
      await departmentService.showStatistics();
    } catch (error) {
      console.error(chalk.red('Error fetching statistics:'), (error as Error).message);
      process.exit(1);
    }
  });

program.parse();