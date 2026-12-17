import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterModule } from '@angular/router';
import { NgbCarousel, NgbCarouselConfig, NgbSlide } from '@ng-bootstrap/ng-bootstrap';
import { catchError, forkJoin, of } from 'rxjs';
import {
  DailySafeReport,
  DailySafeReportService,
} from 'src/app/reports/service/daily-safe-report.service';
import {
  SalesRoportService,
  TopProduct,
} from 'src/app/reports/service/sales-roport.service';
import { ProductServiceService } from 'src/app/stock/service/product-service.service';
import { Arabic } from 'src/app/text';

interface ImagesModel {
  src: string;
  header: string;
  discription: string;
}

interface ProductStockRow {
  numberUnitsInStock?: number | string | null;
  alertUnits?: number | string | null;
}

interface KpiCard {
  key: string;
  label: string;
  value: number | null;
  hint: string;
  format: string;
  money: boolean;
  tone: 'brand' | 'accent' | 'warning' | 'danger';
  link: string;
  visible: boolean;
}

interface TrendBar {
  key: string;
  label: string;
  total: number;
  height: number;
  isToday: boolean;
}

interface SalesMix {
  cash: number;
  credit: number;
  total: number;
  cashPct: number;
  creditPct: number;
  cashLen: number;
  creditLen: number;
}

interface StockHealth {
  ok: number;
  low: number;
  out: number;
  total: number;
}

interface TopProductBar extends TopProduct {
  pct: number;
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  imports: [NgbCarousel, NgbSlide, RouterModule, DecimalPipe, DatePipe],
})
export class HomeComponent implements OnInit {
  private config = inject(NgbCarouselConfig);
  private dailyService = inject(DailySafeReportService);
  private productService = inject(ProductServiceService);
  private salesService = inject(SalesRoportService);
  private destroyRef = inject(DestroyRef);

  readonly ar: Arabic = new Arabic();
  readonly home = this.ar.homeDashboard;
  readonly donutCircumference = 301.6;
  readonly gridLines = [20, 80, 140, 200];

  showNavigationArrows = false;
  showNavigationIndicators = false;

  today = new Date();
  daily: DailySafeReport | null = null;
  productsLoaded = false;
  lowStockCount = 0;
  outOfStockCount = 0;
  trendBars: TrendBar[] = [];
  salesMix: SalesMix = {
    cash: 0,
    credit: 0,
    total: 0,
    cashPct: 0,
    creditPct: 0,
    cashLen: 0,
    creditLen: 0,
  };
  stockHealth: StockHealth = { ok: 0, low: 0, out: 0, total: 0 };
  topProducts: TopProductBar[] = [];
  isLoading = false;
  hasError = false;
  expanded = false;

  private readonly permission = sessionStorage.getItem('auth-permission') ?? '';
  canReturns = true;
  canPurchases = this.permission.includes('FULL_PERMISSION');
  canStock = true;

  constructor() {
    // customize default values of carousels used by this component tree
    this.config.interval = 10000;
    this.config.wrap = false;
    this.config.keyboard = false;
    this.config.pauseOnHover = false;
  }

  ngOnInit(): void {
    this.load();
  }

  toggleDashboard(): void {
    this.expanded = !this.expanded;
  }

  load(): void {
    const today = new Date();
    const start6 = this.addDays(today, -6);
    const tomorrow = this.addDays(today, 1);

    this.today = today;
    this.isLoading = true;

    forkJoin({
      daily: this.dailyService
        .getDailyReport(this.formatDate(today))
        .pipe(catchError(() => of(null))),
      products: this.productService
        .findAll()
        .pipe(catchError(() => of(null))),
      payments: this.salesService
        .getSales(this.formatDate(start6), this.formatDate(tomorrow))
        .pipe(catchError(() => of([]))),
      top: this.salesService
        .getTopProducts(this.formatDate(start6), this.formatDate(today), 5)
        .pipe(catchError(() => of([]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ daily, products, payments, top }) => {
        this.daily = daily;
        this.hasError = daily === null;
        this.productsLoaded = products !== null;
        this.buildTrend(payments ?? []);
        this.buildMix(daily);
        this.buildStockHealth(products ?? []);
        this.buildTopProducts(top ?? []);
        this.isLoading = false;
      });
  }

  get cards(): KpiCard[] {
    const d = this.daily;

    const list: KpiCard[] = [
      {
        key: 'sales',
        label: this.home.sales,
        value: d ? Number(d.totalSales ?? 0) : null,
        hint: `${this.home.cash} ${this.money(d?.cashSales)} · ${this.home.credit} ${this.money(d?.creditSales)}`,
        format: '1.2-2',
        money: true,
        tone: 'brand',
        link: '/saleOrder',
        visible: true,
      },
      {
        key: 'invoices',
        label: this.home.invoices,
        value: d ? d.cashSalesDetails?.length ?? 0 : null,
        hint: this.home.invoiceUnit,
        format: '1.0-0',
        money: false,
        tone: 'accent',
        link: '/saleOrder',
        visible: true,
      },
      {
        key: 'returns',
        label: this.home.returns,
        value: d ? Number(d.totalRetrievals ?? 0) : null,
        hint: `${d?.cashRetrievalsDetails?.length ?? 0} ${this.home.returnUnit}`,
        format: '1.2-2',
        money: true,
        tone: 'warning',
        link: '/retrivals',
        visible: this.canReturns,
      },
      {
        key: 'purchases',
        label: this.home.purchases,
        value: d ? Number(d.totalPurchases ?? 0) : null,
        hint: `${d?.purchasesDetails?.length ?? 0} ${this.home.purchaseUnit}`,
        format: '1.2-2',
        money: true,
        tone: 'accent',
        link: '/purchases',
        visible: this.canPurchases,
      },
      {
        key: 'stock',
        label: this.home.lowStock,
        value: this.canStock && this.productsLoaded ? this.lowStockCount : null,
        hint: `${this.outOfStockCount} ${this.home.out}`,
        format: '1.0-0',
        money: false,
        tone: 'danger',
        link: '/stock',
        visible: this.canStock,
      },
    ];

    return list.filter((card) => card.visible);
  }

  get trendHasData(): boolean {
    return this.trendBars.some((bar) => bar.total > 0);
  }

  get trendTotal(): number {
    return this.trendBars.reduce((sum, bar) => sum + bar.total, 0);
  }

  get trendAria(): string {
    return `${this.home.salesTrend}: ${this.money(this.trendTotal)} ${this.home.currency}`;
  }

  get mixAria(): string {
    const m = this.salesMix;
    return `${this.home.cashVsCredit}: ${this.home.cash} ${this.money(m.cash)} (${m.cashPct}%) · ${this.home.credit} ${this.money(m.credit)} (${m.creditPct}%)`;
  }

  get stockAria(): string {
    const s = this.stockHealth;
    return `${this.home.stockHealth}: ${this.home.ok} ${s.ok} · ${this.home.low} ${s.low} · ${this.home.out} ${s.out}`;
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  addDays(date: Date, days: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }

  private buildTrend(payments: any[]): void {
    const keys: string[] = [];
    const totals = new Map<string, number>();

    for (let i = 6; i >= 0; i--) {
      const key = this.formatDate(this.addDays(this.today, -i));
      keys.push(key);
      totals.set(key, 0);
    }

    // createdDate is a DATE column serialised as yyyy-MM-dd; slice the date part
    // instead of `new Date(...)` so grouping never shifts across a timezone.
    for (const payment of payments) {
      const raw = payment?.createdDate;
      if (typeof raw !== 'string') continue;
      const key = raw.slice(0, 10);
      if (!totals.has(key)) continue;
      totals.set(key, (totals.get(key) ?? 0) + Number(payment?.netCost ?? 0));
    }

    const values = keys.map((key) => totals.get(key) ?? 0);
    const max = Math.max(...values, 0);

    this.trendBars = keys.map((key, index) => {
      const total = values[index];
      return {
        key,
        label: `${key.slice(8, 10)}/${key.slice(5, 7)}`,
        total,
        height: total > 0 ? Math.max(4, Math.round((total / max) * 180)) : 4,
        isToday: index === keys.length - 1,
      };
    });
  }

  private buildMix(daily: DailySafeReport | null): void {
    const cash = Number(daily?.cashSales ?? 0);
    const credit = Number(daily?.creditSales ?? 0);
    const total = cash + credit;
    const cashPct = total > 0 ? Math.round((cash / total) * 1000) / 10 : 0;
    const creditPct = total > 0 ? Math.round((100 - cashPct) * 10) / 10 : 0;

    this.salesMix = {
      cash,
      credit,
      total,
      cashPct,
      creditPct,
      cashLen: Number(((this.donutCircumference * cashPct) / 100).toFixed(2)),
      creditLen: Number(((this.donutCircumference * creditPct) / 100).toFixed(2)),
    };
  }

  private buildStockHealth(products: ProductStockRow[]): void {
    let ok = 0;
    let low = 0;
    let out = 0;

    for (const product of products) {
      const units = Number(product?.numberUnitsInStock ?? 0);
      const alert = Number(product?.alertUnits ?? 0);

      if (units <= 0) out++;
      else if (units < alert) low++;
      else ok++;
    }

    this.lowStockCount = low;
    this.outOfStockCount = out;
    this.stockHealth = { ok, low, out, total: ok + low + out };
  }

  private buildTopProducts(top: TopProduct[]): void {
    const rows = top.map((row) => ({
      ...row,
      revenue: Number(row.revenue ?? 0),
    }));
    const maxRevenue = rows.reduce((max, row) => Math.max(max, row.revenue), 0);

    this.topProducts = rows.map((row) => ({
      ...row,
      pct: maxRevenue > 0 ? (row.revenue / maxRevenue) * 100 : 0,
    }));
  }

  private money(value: number | null | undefined): string {
    const numeric = Number(value ?? NaN);
    if (Number.isNaN(numeric)) return '—';
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  }

  // Phase B (§5 step 6): WebP at 1920px wide. The originals were 5300-8000px
  // JPEGs totalling 13.67 MB; the template renders these through an
  // object-fit: cover box, so downscaling changes no framing.
  images: ImagesModel[] = [
    { src: 'assets/home4.webp', header: 'Omelnour Eco Systems', discription: '' },
    { src: 'assets/home2.webp', header: 'Together We Can', discription: '' },
    { src: 'assets/home.webp', header: 'Do your Work Quietly', discription: '' },
    { src: 'assets/home5.webp', header: 'Never Stop Dreaming', discription: '' },
  ];
}
