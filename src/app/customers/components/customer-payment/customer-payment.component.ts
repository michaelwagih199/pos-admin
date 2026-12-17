import { Component, OnInit, inject } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin, Observable } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import { CustomerModel } from 'src/app/customers/model/customer-model';
import { CustomerPaymentService } from 'src/app/customers/service/customer-payment.service';
import { CustomerService } from 'src/app/customers/service/customer.service';
import { Arabic } from 'src/app/text';
import { Dir } from '@angular/cdk/bidi';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatIcon } from '@angular/material/icon';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatFormField, MatLabel, MatInput, MatSuffix, MatError, MatHint } from '@angular/material/input';
import { MatSelect } from '@angular/material/select';
import { MatAutocompleteTrigger, MatAutocomplete, MatOption } from '@angular/material/autocomplete';
import { MatDivider } from '@angular/material/divider';
import { MatDatepickerInput, MatDatepickerToggle, MatDatepicker } from '@angular/material/datepicker';
import { MatButton, MatIconButton } from '@angular/material/button';
import { AsyncPipe, DecimalPipe } from '@angular/common';

@Component({
    selector: 'app-customer-payment',
    templateUrl: './customer-payment.component.html',
    styleUrls: ['./customer-payment.component.scss'],
    imports: [Dir, MatProgressBar, MatIcon, MatCard, MatCardContent, ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatError, MatHint, MatSelect, MatAutocompleteTrigger, MatSuffix, MatAutocomplete, MatOption, MatDivider, MatDatepickerInput, MatDatepickerToggle, MatDatepicker, MatButton, MatIconButton, AsyncPipe, DecimalPipe]
})
export class CustomerPaymentComponent implements OnInit {
  private fb = inject(FormBuilder);
  private customerService = inject(CustomerService);
  private customerPaymentService = inject(CustomerPaymentService);
  private snackBar = inject(MatSnackBar);

  arabic: Arabic = new Arabic();
  validateForm!: FormGroup;

  // Autocomplete over full CustomerModel objects (loaded once)
  customerControl = new FormControl('');
  allCustomers: CustomerModel[] = [];
  filteredCustomers!: Observable<CustomerModel[]>;

  selectedCustomer: CustomerModel | null = null;
  currentBalance = 0;
  isLoading = false;

  ngOnInit(): void {
    this.validateForm = this.fb.group({
      paymentDate: [this.today(), [Validators.required]],
      // Auto-synced from Σ detail lines — kept editable; save is blocked on mismatch.
      paymentValue: [null, [Validators.required, Validators.min(0.01)]],
      notes: [null],
      details: this.fb.array([]),
    });
    this.details.valueChanges.subscribe(() => this.syncMasterTotal());
    // Start with one line — the old single-line behavior stays reachable.
    this.addDetailLine();
    this.loadCustomers();
  }

  // ---------- Data ----------
  /**
   * Loads ALL active customers once (excludes archived + DEFAULT_CUSTOMER).
   * Backend paginated endpoint is reused with a large page size — no new API needed.
   */
  private loadCustomers() {
    this.isLoading = true;
    this.customerService
      .getAllPagination({ page: 0, size: 1000, sortBy: 'customerName' })
      .subscribe(
        (res: any) => {
          this.allCustomers = res?.customers ?? [];
          this.isLoading = false;
          this.filteredCustomers = this.customerControl.valueChanges.pipe(
            startWith(''),
            map((v) => this.filter(v ?? ''))
          );
        },
        (err) => {
          this.isLoading = false;
          console.error(err);
        }
      );
  }

  private filter(value: string | CustomerModel): CustomerModel[] {
    const text = (typeof value === 'string' ? value : value?.customerName ?? '')
      .toLowerCase()
      .trim();
    if (!text) return this.allCustomers.slice(0, 50); // cap initial dropdown
    return this.allCustomers.filter((c) =>
      c.customerName?.toLowerCase().includes(text)
    );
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

  // ---------- Events ----------
  /** Display the customer's name in the input box */
  displayFn(customer: CustomerModel | string | null): string {
    if (!customer) return '';
    return typeof customer === 'string' ? customer : customer.customerName ?? '';
  }

  /** Called when user picks a suggestion — object already available, no extra lookup */
  onCustomerSelected(customer: CustomerModel) {
    if (!customer || !customer.id) return;
    this.selectedCustomer = customer;
    this.loadBalance(customer.id);
  }

  private loadBalance(customerId: number) {
    this.isLoading = true;

    forkJoin({
      netCost: this.customerPaymentService.getcustomerNetCostOrder(customerId),
      totalPaid: this.customerPaymentService.getAllPayment(customerId),
    }).subscribe({
      next: ({ netCost, totalPaid }) => {
        const net = Number(netCost) || 0;
        const paid = Number(totalPaid) || 0;
        this.currentBalance = net - paid;   // 👈 matches payments tab exactly
        this.isLoading = false;
      },
      error: (err) => {
        this.currentBalance = 0;
        this.isLoading = false;
        console.error(err);
      },
    });
  }

  save() {
    if (!this.selectedCustomer) {
      this.toast(this.arabic.customerPayment.customerRequired);
      return;
    }
    if (this.details.invalid) {
      this.details.markAllAsTouched();
      return;
    }
    if (this.validateForm.invalid) {
      this.validateForm.markAllAsTouched();
      return;
    }

    const v = this.validateForm.value;
    const total = this.detailsTotal;
    if (Number(v.paymentValue) !== total) {
      this.toast(this.arabic.customerPayment.detailsMismatch);
      return;
    }

    const payload = {
      model: {
        paymentDate: v.paymentDate,
        paymentValue: total,
        notes: v.notes || '',
        customer: this.selectedCustomer,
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

    this.isLoading = true;
    this.customerPaymentService
      .createPaymentWithDetails(payload, this.selectedCustomer.id)
      .subscribe(
        () => {
          this.isLoading = false;
          this.toast(this.arabic.customerPayment.savedSuccess);
          this.loadBalance(this.selectedCustomer!.id);
          this.resetLines();
        },
        (err) => {
          this.isLoading = false;
          this.toast(err?.error?.message || this.arabic.customerPayment.saveFailed);
        }
      );
  }

  private resetLines(): void {
    this.details.clear();
    this.addDetailLine();
    this.validateForm.patchValue({ paymentValue: null, notes: null });
  }

  reset() {
    this.selectedCustomer = null;
    this.currentBalance = 0;
    this.customerControl.setValue('');
    this.validateForm.reset({ paymentDate: this.today() });
    this.resetLines();
  }

  // ---------- Computed ----------
  get remainingAfter(): number {
    const v = Number(this.validateForm?.get('paymentValue')?.value) || 0;
    return this.currentBalance - v;      // 👈 allow negative (credit balance)
  }

  get isOverPayment(): boolean {
    const v = Number(this.validateForm?.get('paymentValue')?.value) || 0;
    return !!this.selectedCustomer && this.currentBalance > 0 && v > this.currentBalance;
  }
  // ---------- Helpers ----------
  private today(): string {
    return new Date().toISOString().substring(0, 10);
  }

  private toast(message: string) {
    this.snackBar.open(message, this.arabic.customerPayment.close, { duration: 3000 });
  }
}
