import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { DailySafeReport } from 'src/app/reports/service/daily-safe-report.service';
import { HomeComponent } from './home.component';

const DAILY: DailySafeReport = {
  date: '',
  customerPayments: 0,
  cashSales: 100,
  creditSales: 50,
  totalSales: 150,
  cashRetrievals: 0,
  totalRetrievals: 20,
  totalPurchases: 40,
  total: 100,
  customerPaymentsDetails: [],
  cashSalesDetails: [],
  cashRetrievalsDetails: [],
  purchasesDetails: [],
};

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  function create(fullPermission: boolean): void {
    if (fullPermission) {
      sessionStorage.setItem('auth-permission', 'FULL_PERMISSION');
    } else {
      sessionStorage.removeItem('auth-permission');
    }

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function flushAll(
    daily: DailySafeReport | null = DAILY,
    products: unknown[] | null = [],
    payments: unknown[] = [],
    top: unknown[] = [],
  ): void {
    httpMock
      .expectOne((req) => req.urlWithParams.includes('/reports/safe/daily'))
      .flush(daily);
    httpMock
      .expectOne((req) => req.urlWithParams.includes('/products/active'))
      .flush(products);
    httpMock
      .expectOne((req) => req.urlWithParams.includes('/reports/sales/top-products'))
      .flush(top);
    httpMock
      .expectOne(
        (req) =>
          req.urlWithParams.includes('/reports/sales') &&
          !req.urlWithParams.includes('top-products'),
      )
      .flush(payments);
  }

  it('should create', () => {
    create(true);
    flushAll();
    expect(component).toBeTruthy();
  });

  it('starts collapsed and expands the dashboard body on toggle', () => {
    create(true);

    expect(component.expanded).toBe(false);
    expect(fixture.nativeElement.querySelector('#dashboard-body')).toBeNull();

    component.toggleDashboard();
    fixture.changeDetectorRef.detectChanges();

    expect(component.expanded).toBe(true);
    expect(fixture.nativeElement.querySelector('#dashboard-body')).not.toBeNull();
  });

  it('shows five KPI cards for a FULL_PERMISSION user', () => {
    create(true);
    flushAll();

    expect(component.cards.length).toBe(5);
    expect(component.cards.map((card) => card.key)).toEqual([
      'sales',
      'invoices',
      'returns',
      'purchases',
      'stock',
    ]);
  });

  it('hides the purchases KPI without FULL_PERMISSION', () => {
    create(false);
    flushAll();

    expect(component.cards.length).toBe(4);
    expect(component.cards.some((card) => card.key === 'purchases')).toBe(false);
  });

  it('builds exactly seven trend bars and sums netCost', () => {
    create(true);
    const today = component.formatDate(new Date());
    flushAll(DAILY, [], [{ createdDate: today, netCost: 100 }], []);

    expect(component.trendBars.length).toBe(7);
    expect(component.trendBars[6].isToday).toBe(true);
    expect(component.trendTotal).toBe(100);
  });

  it('mirrors the backend stock status rules', () => {
    create(true);
    flushAll(DAILY, [
      { numberUnitsInStock: 0, alertUnits: 5 },
      { numberUnitsInStock: 2, alertUnits: 5 },
      { numberUnitsInStock: 10, alertUnits: 5 },
    ]);

    expect(component.stockHealth).toEqual({ ok: 1, low: 1, out: 1, total: 3 });
    expect(component.lowStockCount).toBe(1);
    expect(component.outOfStockCount).toBe(1);
  });

  it('renders the empty/error states when the daily source fails', async () => {
    create(true);
    flushAll(null, null, [], []);
    await fixture.whenStable();
    component.expanded = true;
    fixture.changeDetectorRef.detectChanges();

    expect(component.hasError).toBe(true);
    expect(component.cards.every((card) => card.value === null)).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('—');
    expect(fixture.nativeElement.textContent).toContain('لا توجد بيانات');
  });
});
