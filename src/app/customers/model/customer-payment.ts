import { CustomerModel } from './customer-model';

export class CustomerPaymentDetailModel {
    id!: number
    paymentType?: string          // 'CASH' | 'CHECK'
    paymentAmount!: number
    checkDueDate?: string
    chequeNumber?: string
    bankName?: string
    customerPaymentId?: number
}

export class CustomerPaymentModel {
    id!: number
    paymentDate!: string
    paymentValue!: number
    notes!: string
    paymentType?: string
    checkDueDate?: string
    customer!: CustomerModel
    createdDate!: string
    /** Detail lines (1..N) — only populated via the withDetails flow. */
    details?: CustomerPaymentDetailModel[]
}