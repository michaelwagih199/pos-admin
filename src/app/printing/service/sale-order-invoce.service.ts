import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { POS_Response } from '../../_helpers/pos-responce';
import { SaleOrderInvoceModel } from '../model/saleOrderInvocesModel';

@Injectable({
  providedIn: 'root'
})
export class SaleOrderInvoceService {
  private http = inject(HttpClient);

  private baseUrl = `${environment.baseUrl}/report/sale-order-invoice`;

  getSaleOrderInvoce(orderCode: any,excludeOrder: string = "Y"): Observable<POS_Response<SaleOrderInvoceModel>> {
    return this.http.get<POS_Response<SaleOrderInvoceModel>>(`${this.baseUrl}/sale-order/${orderCode}?excludeOrder=${excludeOrder}`);
  }


printSaleOrderInvoice(orderCode: any, excludeOrder: string = "Y"): Observable<Blob> {
  return this.http.get(`${this.baseUrl}/pdf/${orderCode}?excludeOrder=${excludeOrder}`, { responseType: "blob" });
}

getSaleOrderInvoiceHtml(orderCode: string, excludeOrder: string = 'Y'): Observable<string> {
  return this.http.get(`${this.baseUrl}/html/${orderCode}`, { params: { excludeOrder }, responseType: 'text' });
}

}
