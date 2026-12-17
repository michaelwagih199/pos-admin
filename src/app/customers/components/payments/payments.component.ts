import { Component, OnInit, inject } from '@angular/core';
import { FormArray, FormGroup, Validators, FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Arabic } from 'src/app/text';
import { CustomerPaymentDetailModel, CustomerPaymentModel } from '../../model/customer-payment';
import { Subscription } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { CustomerPaymentService } from '../../service/customer-payment.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CustomerModel } from '../../model/customer-model';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationDialog } from 'src/app/shared/components/layout/dialog/confirmation/confirmation.component';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatFormField, MatLabel, MatInput, MatSuffix, MatError, MatHint } from '@angular/material/input';
import { MatSelect, MatOption } from '@angular/material/select';
import { MatDatepickerInput, MatDatepickerToggle, MatDatepicker } from '@angular/material/datepicker';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDivider } from '@angular/material/divider';
import { MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow } from '@angular/material/table';
import { MatIcon } from '@angular/material/icon';
import { NgxPaginationModule } from 'ngx-pagination';
import { DatePipe, DecimalPipe } from '@angular/common';

@Component({
    selector: 'app-payments',
    templateUrl: './payments.component.html',
    styleUrls: ['./payments.component.scss'],
    imports: [MatProgressBar, ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatError, MatHint, MatSelect, MatOption, MatDatepickerInput, MatDatepickerToggle, MatSuffix, MatDatepicker, MatButton, MatIconButton, MatDivider, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatIcon, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow, NgxPaginationModule, DatePipe, DecimalPipe]
})
export class PaymentsComponent implements OnInit {
  private fb = inject(FormBuilder);
  private customerPaymentService = inject(CustomerPaymentService);
  private route = inject(ActivatedRoute);
  private dialog = inject(MatDialog);
  private router = inject(Router);
  private _snackBar = inject(MatSnackBar);


  private routeSub!: Subscription;
  validateForm!: FormGroup;
  arabic: Arabic = new Arabic()
  customer: CustomerModel = new CustomerModel()
  customerId!: number
  isLoading: boolean = false
  allPayment: any = 0.0
  indebtedness: any = 0.0

  customerPaymentList!: CustomerPaymentModel[]
  //for tables
  displayedColumns: string[] = ['expand', 'id', 'paymentDate', 'paymentValue', 'paymentType', 'checkDueDate', 'notes', 'actions']

  // Expandable row: currently expanded payment + lazy-loaded detail cache per row.
  expandedRow: CustomerPaymentModel | null = null;
  detailCache = new Map<number, CustomerPaymentDetailModel[]>();

  ngOnInit(): void {
    this.validateform()
    this.getCustomerId()
    this.retrivePayment()
  }
  /**
   * data
   */
  getCustomerId() {
    this.routeSub = this.route.params.subscribe(params => {
      this.customerId = params['id']
    });
  }

  retrivePayment() {
    this.isLoading = true
    const params = this.getRequestParams(this.page, this.pageSize);
    this.customerPaymentService.findByCustomerId(params, this.customerId)
      .subscribe(
        data => {
          this.isLoading = false
          this.customerPaymentList = data.customerPayment;
          this.count = data.totalItems;
          this.getAllPayment()
          this.getCustomerOrdersCost()
        },
        error => {
          this.isLoading = false
          console.log(error);
        });
  }

  getAllPayment() {
    this.customerPaymentService.getAllPayment(this.customerId).subscribe(data => {
      this.allPayment = data
    }, error => console.log(error))
  }


  getCustomerOrdersCost() {
    this.customerPaymentService.getcustomerNetCostOrder(this.customerId).subscribe(data => {
      this.indebtedness = data
    }, error => console.log(error))
  }

  /**
   * events
   */

  addPayment() {
    const v = this.validateForm.value;
    if (this.details.invalid || this.validateForm.invalid) {
      this.validateForm.markAllAsTouched();
      return;
    }
    const total = this.detailsTotal;
    if (Number(v.paymentValue) !== total) {
      this.openSnackBar(this.arabic.customerPayment.detailsMismatch, '');
      return;
    }

    const payload = {
      model: {
        paymentValue: total,
        paymentDate: v.paymentDate,
        notes: v.notes || '',
      },
      details: this.details.controls.map((line) => {
        const lv: any = line.value;
        const isCheck = lv.paymentType === 'CHECK';
        return {
          paymentType: isCheck ? 'CHECK' : 'CASH',
          amount: Number(lv.amount),
          checkDueDate: isCheck ? lv.checkDueDate || null : null,
          chequeNumber: isCheck ? lv.chequeNumber || null : null,
          bankName: isCheck ? lv.bankName || null : null,
        };
      }),
    };

    this.isLoading = true
    this.customerPaymentService.createPaymentWithDetails(payload, this.customerId)
      .subscribe(data => {
        this.isLoading = false
        this.openSnackBar(`${this.arabic.util.saved}`, '')
        this.retrivePayment()
        this.resetLines()
      }, error => {
        this.isLoading = false
        console.log(error)
        this.openSnackBar(error?.error?.message || this.arabic.customerPayment.saveFailed, '')
      })
  }


  deletePayment(obj: CustomerPaymentModel) {
    const dialogRef = this.dialog.open(ConfirmationDialog, {
      data: {
        message: `${this.arabic.stock.category.util.dialog.deleteDialog.title}: ${obj.paymentValue}`,
        buttonText: {
          ok: `${this.arabic.stock.category.util.dialog.dialogButtons.ok}`,
          cancel: `${this.arabic.stock.category.util.dialog.dialogButtons.cancel}`
        }
      }
    });
    dialogRef.afterClosed().subscribe((confirmed: boolean) => {
      if (confirmed) {
        this.customerPaymentService.delete(obj.id).subscribe(data => {
          this.openSnackBar(`${this.arabic.stock.category.util.dialog.notification.deleted}`, '')
          // Drop the cached detail lines of the archived payment.
          this.detailCache.delete(obj.id);
          if (this.expandedRow?.id === obj.id) this.expandedRow = null;
          this.retrivePayment()

        }, error => console.log(error))
        const a = document.createElement('a');
        a.click();
        a.remove();
      }
    });
  }

  /**
   * uiux
   */
  validateform() {
    this.validateForm = this.fb.group({
      paymentValue: [null, [Validators.required, Validators.min(0.01)]],
      paymentDate: [null, [Validators.required]],
      notes: [null,],
      details: this.fb.array([]),
    });
    this.details.valueChanges.subscribe(() => this.syncMasterTotal());
    // Start with one line — the old single-line behavior stays reachable.
    this.addDetailLine();
  }

  // ---------- Detail lines (FormArray) ----------
  get details(): FormArray {
    return this.validateForm.get('details') as FormArray;
  }

  addDetailLine(): void {
    const line: FormGroup = this.fb.group({
      paymentType: ['CASH'],           // null → CASH default on save (matches backend fallback)
      amount: [null, [Validators.required, Validators.min(0.01)]],
      checkDueDate: [null],
      chequeNumber: [null],
      bankName: [null],
    });
    this.details.push(line);
  }

  removeDetailLine(index: number): void {
    if (this.details.length <= 1) return; // keep at least one line
    this.details.removeAt(index);
  }

  /** Mirrors the backend CHECK rules: due date + cheque number required. */
  onLineTypeChange(index: number, type: string | null): void {
    const line = this.details.at(index);
    const dueControl = line.get('checkDueDate');
    const chequeControl = line.get('chequeNumber');
    if (type !== 'CHECK') {
      dueControl?.setValue(null);
      chequeControl?.setValue(null);
    }
    dueControl?.setValidators(type === 'CHECK' ? [Validators.required] : []);
    chequeControl?.setValidators(type === 'CHECK' ? [Validators.required] : []);
    dueControl?.updateValueAndValidity();
    chequeControl?.updateValueAndValidity();
  }

  get detailsTotal(): number {
    return this.details.controls.reduce(
      (sum, line) => sum + (Number(line.get('amount')?.value) || 0), 0);
  }

  private syncMasterTotal(): void {
    // Master paymentValue auto-syncs from Σ lines — the backend still rejects
    // a mismatched save (Σ(details) must equal the master total exactly).
    this.validateForm.get('paymentValue')?.setValue(this.detailsTotal, { emitEvent: false });
  }

  get isDetailsMismatch(): boolean {
    const v = Number(this.validateForm?.get('paymentValue')?.value) || 0;
    return v !== this.detailsTotal;
  }

  private resetLines(): void {
    this.details.clear();
    this.addDetailLine();
    this.validateForm.patchValue({ paymentValue: null, notes: null });
  }

  // ---------- Expandable detail rows (lazy-loaded) ----------
  toggleDetails(row: CustomerPaymentModel) {
    this.expandedRow = this.expandedRow === row ? null : row;
    if (this.expandedRow) this.loadDetails(row);
  }

  loadDetails(row: CustomerPaymentModel) {
    if (this.detailCache.has(row.id)) return; // cached — no extra call
    this.customerPaymentService.getPaymentDetails(row.id).subscribe(
      (details: CustomerPaymentDetailModel[]) => this.detailCache.set(row.id, details ?? []),
      error => console.log(error)
    );
  }

  openSnackBar(message: string, action: string) {
    this._snackBar.open(message, action, {
      duration: 2000,
    });
  }

  page = 1;
  count = 0;
  pageSize = 6;

  handlePageChange(event: any) {
    this.page = event;
    this.retrivePayment();
  }


  getRequestParams(page: any, pageSize: any) {
    // tslint:disable-next-line:prefer-const
    let params: any = {};
    if (page) {
      params[`page`] = page - 1;
    }
    if (pageSize) {
      params[`size`] = pageSize;
    }
    return params;
  }

}
