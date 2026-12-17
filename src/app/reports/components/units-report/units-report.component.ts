import { Component } from '@angular/core';
import {
  ProductUnitsReport,
  ProductUnitsRow,
  SalesRoportService,
} from '../../service/sales-roport.service';
import { ExcelService } from 'src/app/excel.service';
import { Arabic } from 'src/app/text';

@Component({
  selector: 'app-units-report',
  standalone: false,
  templateUrl: './units-report.component.html',
  styleUrls: ['./units-report.component.scss'],
})
export class UnitsReportComponent {
  startDate: Date = this.startOfMonth();
  endDate: Date = new Date();
  report: ProductUnitsReport | null = null;
  loading = false;
  arabic: Arabic = new Arabic();

  constructor(
    private salesRoportService: SalesRoportService,
    private excelService: ExcelService
  ) {}

  getReport(): void {
    if (!this.startDate || !this.endDate) {
      return;
    }
    this.loading = true;
    this.salesRoportService
      .getProductUnitsReport(this.formatDate(this.startDate), this.formatDate(this.endDate))
      .subscribe({
        next: (res) => {
          this.report = res;
          this.loading = false;
        },
        error: () => {
          this.report = null;
          this.loading = false;
        },
      });
  }

  exportAsXLSX(): void {
    if (!this.report || !this.report.products || this.report.products.length === 0) {
      return;
    }
    const labels = this.arabic.unitsReport.table;
    const exportRows: any[] = this.report.products.map((p: ProductUnitsRow) => ({
      [labels.productCode]: p.productCode,
      [labels.productName]: p.productName,
      [labels.unit]: p.measurementUnit,
      [labels.unitsSold]: p.unitsSold,
      [labels.unitsReturned]: p.unitsReturned,
      [labels.netUnits]: p.netUnits,
      [labels.rollsSold]: p.rollsSold,
      [labels.rollsReturned]: p.rollsReturned,
      [labels.rollsNet]: p.rollsNet,
    }));
    // Totals come from the backend envelope — never recomputed client-side.
    exportRows.push({
      [labels.productCode]: '',
      [labels.productName]: this.arabic.unitsReport.totalRow,
      [labels.unit]: '',
      [labels.unitsSold]: this.report.totalUnitsSold,
      [labels.unitsReturned]: this.report.totalUnitsReturned,
      [labels.netUnits]: this.report.totalNetUnits,
      [labels.rollsSold]: this.report.totalRollsSold,
      [labels.rollsReturned]: this.report.totalRollsReturned,
      [labels.rollsNet]: this.report.totalRollsNet,
    });
    this.excelService.exportAsExcelFile(exportRows, 'units_sold_report');
  }

  private formatDate(date: Date): string {
    const d = new Date(date);
    const month = ('0' + (d.getMonth() + 1)).slice(-2);
    const day = ('0' + d.getDate()).slice(-2);
    return [d.getFullYear(), month, day].join('-');
  }

  private startOfMonth(): Date {
    const d = new Date();
    d.setDate(1);
    return d;
  }
}
