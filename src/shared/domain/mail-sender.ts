export interface Mail {
    to: string;
    subject: string;
    text: string;
}

export abstract class MailSender {
    abstract send(mail: Mail): Promise<void>;
}
