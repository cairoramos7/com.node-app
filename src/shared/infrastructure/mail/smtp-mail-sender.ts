import nodemailer from 'nodemailer';
import { Mail, MailSender } from '@/shared/domain/mail-sender';

export class SmtpMailSender extends MailSender {
    private readonly transporter;

    constructor(
        url: string,
        private readonly from: string
    ) {
        super();
        this.transporter = nodemailer.createTransport(url);
    }

    async send(mail: Mail): Promise<void> {
        await this.transporter.sendMail({ from: this.from, ...mail });
    }
}
