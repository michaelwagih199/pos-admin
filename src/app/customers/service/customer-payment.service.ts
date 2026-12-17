import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CustomerPaymentService {
  private http = inject(HttpClient);

  private baseUrl = `${environment.baseUrl}/customerPayments`; 

  findByCustomerId(params:any,customerId:any):Observable<any> {
    return this.http.get(`${this.baseUrl}/customer?customerId=${customerId}`, { params });
  } 
  
  createPayment(object: any,customerId:any): Observable<any>  {
    return this.http.post(`${this.baseUrl}?customerId=${customerId}`, object);
  }

  /** Master/details save: { model, details: [{ paymentType, amount, checkDueDate, chequeNumber, bankName }] } */
  createPaymentWithDetails(payload: any, customerId: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/withDetails?customerId=${customerId}`, payload);
  }

  /** Non-archived detail lines of one payment invoice. */
  getPaymentDetails(paymentId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/details?paymentId=${paymentId}`);
  }

  getAllPayment(customerId:any): Observable<any>{
    return this.http.get(`${this.baseUrl}/totalPayment?customerId=${customerId}`);
  }

  getcustomerNetCostOrder(customerId:any): Observable<any>{
    //http://localhost:8080/api/customerPayments/customerNetCost?customerId=2
    return this.http.get(`${this.baseUrl}/customerNetCost?customerId=${customerId}`);
  }


  delete(id: number): Observable<any> {
    return this.http.put(`${this.baseUrl}/archive?id=${id}`, null);
  }


}
