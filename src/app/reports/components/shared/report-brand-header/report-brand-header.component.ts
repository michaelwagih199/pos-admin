import { Component, OnInit } from '@angular/core';
import { ReportBrandingService } from 'src/app/core/services/report-branding.service';

@Component({
  selector: 'app-report-brand-header',
  standalone: true,
  templateUrl: './report-brand-header.component.html',
  styleUrls: ['./report-brand-header.component.scss'],
})
export class ReportBrandHeaderComponent implements OnInit {
  shopName = '';
  logoDataUri = '';

  constructor(private brandingService: ReportBrandingService) {}

  ngOnInit(): void {
    this.brandingService.getBranding().subscribe({
      next: (branding) => {
        this.shopName = branding.shopName;
        this.logoDataUri = branding.logoDataUri;
      },
      error: () => { /* leave blank rather than render a broken image */ },
    });
  }
}
