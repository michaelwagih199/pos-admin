import { Component, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

import { filter, switchMap, take } from 'rxjs/operators';
import { DataService } from 'src/app/shared/service/data.service';

import { SaleOrderInvoceService } from '../service/sale-order-invoce.service';

export interface data {
  orderCode: any;
  excludeOrder:string;
}

@Component({
    selector: 'app-recipt-report',
    templateUrl: './recipt-report.component.html',
    styleUrls: ['./recipt-report.component.scss'],
    encapsulation: ViewEncapsulation.None
})
export class ReciptReportComponent
  implements OnInit {
    private router = inject(Router);
    private dataServer = inject(DataService);
    private salOrderPayment = inject(SaleOrderInvoceService);
    private _snackBar = inject(MatSnackBar);

  ngOnInit(): void {
    const w = window.open('', '_blank');
    if (!w) {
      this.openSnackBar('يرجى السماح بالنوافذ المنبثقة', 'error');
      this.toSaleOrder('saleOrder');
      return;
    }
    w.document.write(
      '<div style="font-family:Cairo,Arial,sans-serif;direction:rtl;padding:24px;color:#44596e">جاري تجهيز الفاتورة…</div>'
    );

    this.dataServer.currentMessage
      .pipe(
        filter((msg): msg is data => !!msg && !!msg.orderCode),
        take(1),
        switchMap((msg) =>
          this.salOrderPayment.getSaleOrderInvoiceHtml(
            String(msg.orderCode),
            msg.excludeOrder ?? 'Y'
          )
        )
      )
      .subscribe({
        next: (html) => {
          w.document.open();
          w.document.write(html);
          w.document.close();
          this.toSaleOrder('saleOrder');
        },
        error: (err) => {
          w.document.open();
          w.document.write(
            '<pre style="font-family:Cairo,Arial,sans-serif;direction:rtl;padding:24px">' +
              (err?.message ?? 'فشل تحميل الفاتورة') +
              '</pre>'
          );
          w.document.close();
          this.openSnackBar(err?.message ?? 'حدث خطأ', 'error');
          this.toSaleOrder('saleOrder');
        },
      });
  }

  redirectTo(uri: string) {
    this.router
      .navigateByUrl('/', { skipLocationChange: true })
      .then(() => this.router.navigate([uri]));
  }

  toSaleOrder(val?: any) {
    this.redirectTo(`/${val}`);
  }

  openSnackBar(message: string, action: string) {
    this._snackBar.open(message, action, {
      duration: 2000,
    });
  }

}
