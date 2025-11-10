import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { BookTicketsDto } from './dto/book-tickets.dto';
import { QRCode } from 'qrcode';
import { jsPDF } from 'jspdf';

@Injectable()
export class TicketsService {
  constructor(private supabaseService: SupabaseService) {}

  async bookTickets(userId: string, bookTicketsDto: BookTicketsDto) {
    const { data, error } = await this.supabaseService.adminRpc('book_tickets', {
      p_event_id: bookTicketsDto.event_id,
      p_user_id: userId,
      p_seat_count: bookTicketsDto.seat_count,
      p_seat_numbers: bookTicketsDto.seat_numbers,
    });

    if (error || !data?.success) {
      throw new BadRequestException(data?.error || 'Failed to book tickets');
    }

    return data;
  }

  async findAll(userId: string, limit = 50, offset = 0) {
    const { data, error } = await this.supabaseService.rpc('get_user_ticket_history', {
      p_user_id: userId,
    });

    if (error) {
      throw new Error(`Failed to fetch tickets: ${error.message}`);
    }

    return data.slice(offset, offset + limit);
  }

  async findOne(ticketId: string, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('tickets')
      .select(`
        *,
        event:events(id, title, date, venue_name, venue_address),
        order:orders(id, total_amount, status, created_at)
      `)
      .eq('id', ticketId)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Ticket with ID ${ticketId} not found`);
    }

    return data;
  }

  async generateQRCode(ticketId: string): Promise<string> {
    try {
      const qrData = JSON.stringify({
        ticket_id: ticketId,
        timestamp: new Date().toISOString(),
      });
      
      return await QRCode.toDataURL(qrData);
    } catch (error) {
      throw new Error(`Failed to generate QR code: ${error.message}`);
    }
  }

  async generateTicketPDF(ticketId: string, userId: string): Promise<string> {
    const ticket = await this.findOne(ticketId, userId);
    
    if (!ticket.qr_code) {
      // Generate QR code if not exists
      const qrCode = await this.generateQRCode(ticketId);
      
      // Update ticket with QR code
      const supabase = this.supabaseService.getClient();
      await supabase
        .from('tickets')
        .update({ qr_code: qrCode })
        .eq('id', ticketId);
      
      ticket.qr_code = qrCode;
    }

    // Generate PDF
    const pdf = new jsPDF();
    
    // Add ticket details
    pdf.setFontSize(20);
    pdf.text('EventConnect Ticket', 20, 30);
    
    pdf.setFontSize(14);
    pdf.text(`Event: ${ticket.event.title}`, 20, 50);
    pdf.text(`Date: ${new Date(ticket.event.date).toLocaleDateString()}`, 20, 65);
    pdf.text(`Venue: ${ticket.event.venue_name}`, 20, 80);
    pdf.text(`Seat: ${ticket.seat_number || 'General'}`, 20, 95);
    pdf.text(`Price: $${ticket.price}`, 20, 110);
    
    // Add QR code
    if (ticket.qr_code) {
      const imgData = ticket.qr_code.replace(/^data:image\/(png|jpg);base64,/, '');
      pdf.addImage(imgData, 'PNG', 140, 50, 50, 50);
    }
    
    // Convert to base64
    const pdfBase64 = pdf.output('datauristring');
    
    // Upload to Supabase storage
    const supabase = this.supabaseService.getAdminClient();
    const fileName = `tickets/${ticketId}.pdf`;
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('tickets')
      .upload(fileName, pdfBase64.split(',')[1], {
        contentType: 'application/pdf',
        upsert: true,
      });
    
    if (uploadError) {
      throw new Error(`Failed to upload PDF: ${uploadError.message}`);
    }
    
    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('tickets')
      .getPublicUrl(fileName);
    
    // Update ticket with PDF URL
    await supabase
      .from('tickets')
      .update({ pdf_url: publicUrl })
      .eq('id', ticketId);
    
    return publicUrl;
  }

  async useTicket(ticketId: string, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('tickets')
      .update({ 
        status: 'used',
        used_at: new Date().toISOString()
      })
      .eq('id', ticketId)
      .eq('user_id', userId)
      .eq('status', 'paid')
      .select()
      .single();

    if (error || !data) {
      throw new BadRequestException('Ticket cannot be used');
    }

    return data;
  }

  async getEventTickets(eventId: string, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    // Check if user is organizer or admin
    const { data: event } = await supabase
      .from('events')
      .select('organizer_id')
      .eq('id', eventId)
      .single();

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

    const { data, error } = await supabase
      .from('tickets')
      .select(`
        *,
        user:users(id, telegram_id, username, first_name, last_name)
      `)
      .eq('event_id', eventId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch event tickets: ${error.message}`);
    }

    return data;
  }
}