import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface ReportBranding {
  shopName: string;
  logoDataUri: string;
}

@Injectable({ providedIn: 'root' })
export class ReportBrandingService {
  private baseUrl = `${environment.baseUrl}/reports/branding`;
  private branding$?: Observable<ReportBranding>;

  constructor(private http: HttpClient) {}

  getBranding(): Observable<ReportBranding> {
    if (!this.branding$) {
      this.branding$ = this.http
        .get<ReportBranding>(this.baseUrl)
        .pipe(shareReplay({ bufferSize: 1, refCount: true }));
    }
    return this.branding$;
  }
}
