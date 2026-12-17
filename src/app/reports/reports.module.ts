import { ProfitsListComponent } from './components/profit-budget/profits-list/profits-list.component';
import { SharedModule } from './../shared/shared.module';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ReportsRoutingModule } from './reports-routing.module';
import { ReportListComponent } from './components/report-list/report-list.component';
import { TreasuryComponent } from './components/safe/treasury/treasury.component';
import { CompoundReportComponent } from './components/compound-report/compound-report.component';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { SalesReportComponent } from './components/sales-report/sales-report.component';
import { DepositWithdrawelsComponent } from './components/safe/deposit-withdrawels/deposit-withdrawels.component';
import { SafeReportComponent } from './components/safe/safe-report/safe-report.component';
import { ProfitsComponent } from './components/profit-budget/profits/profits.component';
import { BugetComponent } from './components/profit-budget/buget/buget.component';
import { DynamicOrdersComponent } from './components/dialog/dynamic-orders/dynamic-orders.component';
import { CollectorReportComponent } from './components/collector-report/collector-report.component';
import { SafeDailyReportComponent } from './components/safe/safe-daily-report/safe-daily-report.component';
import { SupplierStatementComponent } from './components/supplier-statement/supplier-statement.component';
import { UnitsReportComponent } from './components/units-report/units-report.component';
import { ReportBrandHeaderComponent } from './components/shared/report-brand-header/report-brand-header.component';

@NgModule({
  declarations: [
    ReportListComponent,
    TreasuryComponent,
    CompoundReportComponent,
    SalesReportComponent,
    DepositWithdrawelsComponent,
    SafeReportComponent,
    ProfitsComponent,
    ProfitsListComponent,
    BugetComponent,
    DynamicOrdersComponent,
    CollectorReportComponent,
    SafeDailyReportComponent,
    SupplierStatementComponent,
    UnitsReportComponent
  ],
  imports: [CommonModule, ReportsRoutingModule, SharedModule, ReportBrandHeaderComponent],
  providers: [{ provide: MAT_DATE_LOCALE, useValue: 'en-GB' }],
})
export class ReportsModule {}
