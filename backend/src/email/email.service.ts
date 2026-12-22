import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  private transporter() {
    if (!process.env.SMTP_USER || !process.env.SMTP_APP_PASSWORD) return null;
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT ?? 465),
      secure: (process.env.SMTP_SECURE ?? 'true') === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_APP_PASSWORD },
    });
  }

  async sendPasswordReset(email: string, resetUrl: string) {
    const transporter = this.transporter();
    if (!transporter) {
      this.logger.warn(`SMTP not configured; password reset link for ${email} was not sent`);
      return false;
    }

    await transporter.sendMail({
      from: `${process.env.MAIL_FROM_NAME ?? 'SEBSAL'} <${process.env.MAIL_FROM_ADDRESS ?? process.env.SMTP_USER}>`,
      to: email,
      subject: 'SEBSAL - Réinitialisation du mot de passe',
      html: `<!doctype html><html><body style="margin:0;background:#f3ece3;font-family:Arial,sans-serif"><table width="100%" style="padding:24px"><tr><td align="center"><table width="600" style="max-width:600px;background:#fff;border-top:4px solid #da9a2c;padding:32px"><tr><td><h1 style="color:#204d39">Réinitialisation du mot de passe</h1><p>Vous avez demandé la réinitialisation de votre mot de passe SEBSAL.</p><p><a href="${resetUrl}" style="display:inline-block;padding:12px 18px;background:#204d39;color:#fff;text-decoration:none;border-radius:6px">Réinitialiser mon mot de passe</a></p><p style="color:#644d3c;font-size:13px">Ce lien expire dans 30 minutes. Si vous n'avez pas fait cette demande, ignorez cet e-mail.</p></td></tr></table></td></tr></table></body></html>`,
      text: `Réinitialisation SEBSAL: ${resetUrl}\nCe lien expire dans 30 minutes.`,
    });
    return true;
  }

  async sendInvitation(email: string, invitationUrl: string) {
    const transporter = this.transporter();
    if (!transporter) {
      this.logger.warn(`SMTP not configured; invitation for ${email} was not sent`);
      return false;
    }
    await transporter.sendMail({
      from: `${process.env.MAIL_FROM_NAME ?? 'SEBSAL'} <${process.env.MAIL_FROM_ADDRESS ?? process.env.SMTP_USER}>`,
      to: email,
      subject: 'SEBSAL - Invitation à rejoindre l’espace membres',
      html: `<!doctype html><html><body style="margin:0;background:#f3ece3;font-family:Arial,sans-serif"><table width="100%" style="padding:24px"><tr><td align="center"><table width="600" style="max-width:600px;background:#fff;border-top:4px solid #da9a2c;padding:32px"><tr><td><h1 style="color:#204d39">Invitation SEBSAL</h1><p>Vous avez été invité à rejoindre SEBSAL Espace Membres.</p><p><a href="${invitationUrl}" style="display:inline-block;padding:12px 18px;background:#204d39;color:#fff;text-decoration:none;border-radius:6px">Activer mon compte</a></p><p style="color:#644d3c;font-size:13px">Ce lien expire après 30 minutes.</p></td></tr></table></td></tr></table></body></html>`,
      text: `Invitation SEBSAL: ${invitationUrl}\nCe lien expire après 30 minutes.`,
    });
    return true;
  }
}
