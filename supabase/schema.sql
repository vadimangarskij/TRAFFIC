-- EventConnect Database Schema
-- PostgreSQL 16.4 with RLS enabled

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- Users table
CREATE TABLE users (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    telegram_id TEXT UNIQUE NOT NULL,
    username TEXT,
    first_name TEXT,
    last_name TEXT,
    role TEXT CHECK (role IN ('user', 'promoter', 'manager', 'admin')) DEFAULT 'user',
    is_verified BOOLEAN DEFAULT FALSE,
    location JSONB, -- {lat: number, lng: number}
    avatar_url TEXT,
    bio TEXT,
    phone TEXT,
    email TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Events table
CREATE TABLE events (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT, -- 'concert', 'party', 'sports', 'theater', etc.
    date TIMESTAMPTZ NOT NULL,
    venue_name TEXT,
    venue_address TEXT,
    venue_location JSONB, -- PostGIS point for geo queries
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    available_seats INTEGER DEFAULT 0,
    total_seats INTEGER DEFAULT 0,
    image_url TEXT,
    video_url TEXT,
    audio_url TEXT,
    organizer_id UUID REFERENCES users(id),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tickets table
CREATE TABLE tickets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    order_id UUID REFERENCES orders(id),
    seat_number TEXT,
    price DECIMAL(10,2) NOT NULL,
    status TEXT CHECK (status IN ('reserved', 'paid', 'used', 'cancelled')) DEFAULT 'reserved',
    qr_code TEXT, -- Base64 encoded QR code
    pdf_url TEXT, -- URL to generated PDF ticket
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Orders table
CREATE TABLE orders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    total_amount DECIMAL(10,2) NOT NULL,
    status TEXT CHECK (status IN ('pending', 'paid', 'cancelled', 'refunded')) DEFAULT 'pending',
    telegram_invoice_id TEXT,
    payment_method TEXT DEFAULT 'telegram',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Promotions table (for promoter sales tracking)
CREATE TABLE promotions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    promoter_id UUID NOT NULL REFERENCES users(id),
    event_id UUID NOT NULL REFERENCES events(id),
    tickets_sold INTEGER DEFAULT 0,
    commission_rate DECIMAL(5,2) DEFAULT 10.00, -- percentage
    total_commission DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Vacancies table
CREATE TABLE vacancies (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    role TEXT CHECK (role IN ('promoter', 'manager', 'security', 'staff', 'other')),
    location TEXT,
    salary_min DECIMAL(10,2),
    salary_max DECIMAL(10,2),
    requirements TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Vacancy applications table
CREATE TABLE vacancy_applications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    vacancy_id UUID NOT NULL REFERENCES vacancies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    status TEXT CHECK (status IN ('pending', 'reviewed', 'accepted', 'rejected')) DEFAULT 'pending',
    message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Matches table (for Tinder-like functionality)
CREATE TABLE matches (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    sender_id UUID NOT NULL REFERENCES users(id),
    receiver_id UUID NOT NULL REFERENCES users(id),
    action TEXT CHECK (action IN ('like', 'pass')) NOT NULL,
    is_mutual BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(sender_id, receiver_id)
);

-- Media files table
CREATE TABLE media_files (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    event_id UUID REFERENCES events(id),
    type TEXT CHECK (type IN ('video', 'audio', 'image')) NOT NULL,
    url TEXT NOT NULL,
    title TEXT,
    description TEXT,
    duration INTEGER, -- in seconds for video/audio
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_users_telegram_id ON users(telegram_id);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_events_date ON events(date);
CREATE INDEX idx_events_category ON events(category);
CREATE INDEX idx_events_location ON events USING GIN (venue_location);
CREATE INDEX idx_tickets_user_id ON tickets(user_id);
CREATE INDEX idx_tickets_event_id ON tickets(event_id);
CREATE INDEX idx_tickets_status ON tickets(status);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_promotions_promoter_id ON promotions(promoter_id);
CREATE INDEX idx_promotions_event_id ON promotions(event_id);
CREATE INDEX idx_vacancies_role ON vacancies(role);
CREATE INDEX idx_vacancy_applications_user_id ON vacancy_applications(user_id);
CREATE INDEX idx_vacancy_applications_vacancy_id ON vacancy_applications(vacancy_id);
CREATE INDEX idx_matches_sender_id ON matches(sender_id);
CREATE INDEX idx_matches_receiver_id ON matches(receiver_id);
CREATE INDEX idx_matches_mutual ON matches(is_mutual);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE vacancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE vacancy_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_files ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Users policies
CREATE POLICY "Users can view all profiles" ON users FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (id = auth.uid());
CREATE POLICY "Service role can insert users" ON users FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- Events policies
CREATE POLICY "Anyone can view active events" ON events FOR SELECT USING (is_active = true);
CREATE POLICY "Organizers can manage own events" ON events FOR ALL USING (organizer_id = auth.uid());
CREATE POLICY "Service role can manage all events" ON events FOR ALL USING (auth.role() = 'service_role');

-- Tickets policies
CREATE POLICY "Users can view own tickets" ON tickets FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Service role can manage all tickets" ON tickets FOR ALL USING (auth.role() = 'service_role');

-- Orders policies
CREATE POLICY "Users can view own orders" ON orders FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Service role can manage all orders" ON orders FOR ALL USING (auth.role() = 'service_role');

-- Promotions policies
CREATE POLICY "Promoters can view own promotions" ON promotions FOR SELECT USING (promoter_id = auth.uid());
CREATE POLICY "Service role can manage all promotions" ON promotions FOR ALL USING (auth.role() = 'service_role');

-- Vacancies policies
CREATE POLICY "Anyone can view active vacancies" ON vacancies FOR SELECT USING (is_active = true);
CREATE POLICY "Creators can manage own vacancies" ON vacancies FOR ALL USING (created_by = auth.uid());
CREATE POLICY "Service role can manage all vacancies" ON vacancies FOR ALL USING (auth.role() = 'service_role');

-- Vacancy applications policies
CREATE POLICY "Users can view own applications" ON vacancy_applications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can create applications" ON vacancy_applications FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Creators can view applications for their vacancies" ON vacancy_applications FOR SELECT USING (
    EXISTS (SELECT 1 FROM vacancies WHERE id = vacancy_id AND created_by = auth.uid())
);
CREATE POLICY "Service role can manage all applications" ON vacancy_applications FOR ALL USING (auth.role() = 'service_role');

-- Matches policies
CREATE POLICY "Users can manage own matches" ON matches FOR ALL USING (
    sender_id = auth.uid() OR receiver_id = auth.uid()
);
CREATE POLICY "Users can view mutual matches" ON matches FOR SELECT USING (
    (receiver_id = auth.uid() OR sender_id = auth.uid()) AND is_mutual = true
);

-- Media files policies
CREATE POLICY "Anyone can view media for active events" ON media_files FOR SELECT USING (
    EXISTS (SELECT 1 FROM events WHERE id = event_id AND is_active = true)
);
CREATE POLICY "Organizers can manage media for own events" ON media_files FOR ALL USING (
    EXISTS (SELECT 1 FROM events WHERE id = event_id AND organizer_id = auth.uid())
);
CREATE POLICY "Service role can manage all media" ON media_files FOR ALL USING (auth.role() = 'service_role');

-- Functions for updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_tickets_updated_at BEFORE UPDATE ON tickets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_promotions_updated_at BEFORE UPDATE ON promotions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_vacancies_updated_at BEFORE UPDATE ON vacancies FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_vacancy_applications_updated_at BEFORE UPDATE ON vacancy_applications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();