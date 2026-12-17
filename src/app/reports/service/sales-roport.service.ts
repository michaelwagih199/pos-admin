import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { POS_Response } from 'src/app/_helpers/pos-responce';
import { OrderPaymentModel } from 'src/app/sale-orders/models/orderPayment';

export interface TopProduct {
  productCode: string;
  productName: string;
  measurementUnit?: string;
  unitsSold: number;
  rollsSold: number;
  revenue: number;
}

export interface ProductUnitsRow {
  productId: number;
  productCode: string;
  productName: string;
  measurementUnit?: string;
  unitsSold: number;
  unitsReturned: number;
  netUnits: number;
  rollsSold: number;
  rollsReturned: number;
  rollsNet: number;
}

export interface ProductUnitsReport {
  products: ProductUnitsRow[];
  totalUnitsSold: number;
  totalUnitsReturned: number;
  totalNetUnits: number;
  totalRollsSold: number;
  totalRollsReturned: number;
  totalRollsNet: number;
  productCount: number;
}

@Injectable({
  providedIn: 'root'
})
export class SalesRoportService {

  private baseUrl = `${environment.baseUrl}/reports/sales`;

  constructor(private http: HttpClient) {}

  getSales(start: any,end:any): Observable<any> {
    return this.http.get(`${this.baseUrl}?start=${start}&end=${end}`);
  }

  getTopProducts(start: string, end: string, limit = 5): Observable<TopProduct[]> {
    return this.http.get<TopProduct[]>(`${this.baseUrl}/top-products`, {
      params: { start, end, limit },
    });
  }

  getProductUnitsReport(start: string, end: string): Observable<ProductUnitsReport> {
    return this.http.get<ProductUnitsReport>(`${this.baseUrl}/units-by-product`, {
      params: { start, end },
    });
  }
  
  getTodaySales(): Observable<POS_Response<OrderPaymentModel[]>> {
    return this.http.get<POS_Response<OrderPaymentModel[]>>(`${this.baseUrl}/today`);
  }
  
  getByCusromerId(customerId:any): Observable<POS_Response<OrderPaymentModel[]>> {
    return this.http.get<POS_Response<OrderPaymentModel[]>>(`${this.baseUrl}/customer/${customerId}`);
  }
  
}
