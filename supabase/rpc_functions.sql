-- EventConnect RPC Functions

-- Function to book tickets with transaction support
CREATE OR REPLACE FUNCTION book_tickets(
    p_event_id UUID,
    p_user_id UUID,
    p_seat_count INTEGER DEFAULT 1,
    p_seat_numbers TEXT[] DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_event RECORD;
    v_order_id UUID;
    v_total_amount DECIMAL(10,2);
    v_ticket_id UUID;
    v_available_seats INTEGER;
    i INTEGER;
BEGIN
    -- Get event and check availability
    SELECT * INTO v_event FROM events WHERE id = p_event_id AND is_active = true;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Event not found or inactive');
    END IF;
    
    -- Check seat availability
    IF p_seat_numbers IS NOT NULL THEN
        -- Check specific seat availability
        SELECT COUNT(*) INTO v_available_seats 
        FROM tickets 
        WHERE event_id = p_event_id 
        AND status != 'cancelled'
        AND seat_number = ANY(p_seat_numbers);
        
        IF v_available_seats > 0 THEN
            RETURN json_build_object('success', false, 'error', 'Some seats are already taken');
        END IF;
    ELSE
        -- Check general availability
        IF v_event.available_seats < p_seat_count THEN
            RETURN json_build_object('success', false, 'error', 'Not enough available seats');
        END IF;
    END IF;
    
    -- Calculate total amount
    v_total_amount := v_event.price * p_seat_count;
    
    -- Start transaction
    BEGIN
        -- Create order
        INSERT INTO orders (user_id, total_amount, status)
        VALUES (p_user_id, v_total_amount, 'pending')
        RETURNING id INTO v_order_id;
        
        -- Update available seats
        UPDATE events 
        SET available_seats = available_seats - p_seat_count
        WHERE id = p_event_id;
        
        -- Create tickets
        FOR i IN 1..p_seat_count LOOP
            INSERT INTO tickets (
                event_id, 
                user_id, 
                order_id, 
                seat_number, 
                price, 
                status
            ) VALUES (
                p_event_id,
                p_user_id,
                v_order_id,
                CASE 
                    WHEN p_seat_numbers IS NOT NULL THEN p_seat_numbers[i]
                    ELSE NULL
                END,
                v_event.price,
                'reserved'
            )
            RETURNING id INTO v_ticket_id;
        END LOOP;
        
        RETURN json_build_object(
            'success', true,
            'order_id', v_order_id,
            'total_amount', v_total_amount,
            'event_title', v_event.title
        );
        
    EXCEPTION
        WHEN OTHERS THEN
            ROLLBACK;
            RETURN json_build_object('success', false, 'error', SQLERRM);
    END;
END;
$$;

-- Function to get nearby users for Tinder-like functionality
CREATE OR REPLACE FUNCTION get_nearby_users(
    p_user_id UUID,
    p_lat DECIMAL,
    p_lng DECIMAL,
    p_radius_km INTEGER DEFAULT 50,
    p_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
    id UUID,
    telegram_id TEXT,
    username TEXT,
    first_name TEXT,
    last_name TEXT,
    avatar_url TEXT,
    bio TEXT,
    distance_km DECIMAL
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.id,
        u.telegram_id,
        u.username,
        u.first_name,
        u.last_name,
        u.avatar_url,
        u.bio,
        -- Calculate distance using Haversine formula
        ROUND(
            6371 * acos(
                cos(radians(p_lat)) * 
                cos(radians((u.location->>'lat')::DECIMAL)) * 
                cos(radians((u.location->>'lng')::DECIMAL) - radians(p_lng)) + 
                sin(radians(p_lat)) * 
                sin(radians((u.location->>'lat')::DECIMAL))
            )::NUMERIC, 
            2
        ) as distance_km
    FROM users u
    WHERE u.id != p_user_id
    AND u.location IS NOT NULL
    AND (u.location->>'lat') IS NOT NULL
    AND (u.location->>'lng') IS NOT NULL
    AND NOT EXISTS (
        SELECT 1 FROM matches m 
        WHERE (m.sender_id = p_user_id AND m.receiver_id = u.id)
        OR (m.sender_id = u.id AND m.receiver_id = p_user_id)
    )
    AND 6371 * acos(
        cos(radians(p_lat)) * 
        cos(radians((u.location->>'lat')::DECIMAL)) * 
        cos(radians((u.location->>'lng')::DECIMAL) - radians(p_lng)) + 
        sin(radians(p_lat)) * 
        sin(radians((u.location->>'lat')::DECIMAL))
    ) <= p_radius_km
    ORDER BY distance_km
    LIMIT p_limit;
END;
$$;

-- Function to handle swipe action and check for mutual match
CREATE OR REPLACE FUNCTION handle_swipe(
    p_sender_id UUID,
    p_receiver_id UUID,
    p_action TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_existing_match RECORD;
    v_mutual_match BOOLEAN := false;
BEGIN
    -- Check if match already exists
    SELECT * INTO v_existing_match 
    FROM matches 
    WHERE (sender_id = p_sender_id AND receiver_id = p_receiver_id)
    OR (sender_id = p_receiver_id AND receiver_id = p_sender_id);
    
    IF FOUND THEN
        -- Update existing match
        IF v_existing_match.sender_id = p_sender_id THEN
            UPDATE matches 
            SET action = p_action 
            WHERE id = v_existing_match.id;
        END IF;
        
        -- Check for mutual like
        IF v_existing_match.action = 'like' AND p_action = 'like' THEN
            UPDATE matches 
            SET is_mutual = true 
            WHERE id = v_existing_match.id;
            v_mutual_match := true;
        END IF;
    ELSE
        -- Create new match
        INSERT INTO matches (sender_id, receiver_id, action, is_mutual)
        VALUES (p_sender_id, p_receiver_id, p_action, false);
        
        -- Check if reverse match exists (mutual like)
        SELECT EXISTS(
            SELECT 1 FROM matches 
            WHERE sender_id = p_receiver_id 
            AND receiver_id = p_sender_id 
            AND action = 'like'
        ) INTO v_mutual_match;
        
        IF v_mutual_match AND p_action = 'like' THEN
            UPDATE matches 
            SET is_mutual = true 
            WHERE sender_id = p_sender_id AND receiver_id = p_receiver_id;
        END IF;
    END IF;
    
    RETURN json_build_object(
        'success', true,
        'action', p_action,
        'mutual_match', v_mutual_match
    );
END;
$$;

-- Function to get dashboard statistics for admin
CREATE OR REPLACE FUNCTION get_admin_dashboard_stats()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_stats JSON;
BEGIN
    SELECT json_build_object(
        'total_users', (SELECT COUNT(*) FROM users),
        'verified_users', (SELECT COUNT(*) FROM users WHERE is_verified = true),
        'total_events', (SELECT COUNT(*) FROM events WHERE is_active = true),
        'upcoming_events', (SELECT COUNT(*) FROM events WHERE date > NOW() AND is_active = true),
        'total_revenue', COALESCE((SELECT SUM(total_amount) FROM orders WHERE status = 'paid'), 0),
        'total_tickets_sold', (SELECT COUNT(*) FROM tickets WHERE status = 'paid'),
        'active_promoters', (SELECT COUNT(DISTINCT promoter_id) FROM promotions),
        'total_commissions', COALESCE((SELECT SUM(total_commission) FROM promotions), 0),
        'open_vacancies', (SELECT COUNT(*) FROM vacancies WHERE is_active = true),
        'pending_applications', (SELECT COUNT(*) FROM vacancy_applications WHERE status = 'pending')
    ) INTO v_stats;
    
    RETURN v_stats;
END;
$$;

-- Function to get promoter statistics
CREATE OR REPLACE FUNCTION get_promoter_stats(p_promoter_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_stats JSON;
BEGIN
    SELECT json_build_object(
        'total_sales', COALESCE((SELECT SUM(tickets_sold) FROM promotions WHERE promoter_id = p_promoter_id), 0),
        'total_commission', COALESCE((SELECT SUM(total_commission) FROM promotions WHERE promoter_id = p_promoter_id), 0),
        'active_events', (SELECT COUNT(*) FROM promotions WHERE promoter_id = p_promoter_id),
        'commission_rate', COALESCE((SELECT AVG(commission_rate) FROM promotions WHERE promoter_id = p_promoter_id), 0),
        'recent_sales', (
            SELECT COALESCE(SUM(tickets_sold), 0)
            FROM promotions 
            WHERE promoter_id = p_promoter_id 
            AND created_at > NOW() - INTERVAL '30 days'
        )
    ) INTO v_stats;
    
    RETURN v_stats;
END;
$$;

-- Function to get events with filters
CREATE OR REPLACE FUNCTION get_events_filtered(
    p_category TEXT DEFAULT NULL,
    p_date_from TIMESTAMPTZ DEFAULT NULL,
    p_date_to TIMESTAMPTZ DEFAULT NULL,
    p_price_min DECIMAL DEFAULT NULL,
    p_price_max DECIMAL DEFAULT NULL,
    p_location_lat DECIMAL DEFAULT NULL,
    p_location_lng DECIMAL DEFAULT NULL,
    p_radius_km INTEGER DEFAULT NULL,
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    title TEXT,
    description TEXT,
    category TEXT,
    date TIMESTAMPTZ,
    venue_name TEXT,
    venue_address TEXT,
    price DECIMAL,
    available_seats INTEGER,
    total_seats INTEGER,
    image_url TEXT,
    organizer_username TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        e.id,
        e.title,
        e.description,
        e.category,
        e.date,
        e.venue_name,
        e.venue_address,
        e.price,
        e.available_seats,
        e.total_seats,
        e.image_url,
        u.username as organizer_username
    FROM events e
    LEFT JOIN users u ON e.organizer_id = u.id
    WHERE e.is_active = true
    AND (p_category IS NULL OR e.category = p_category)
    AND (p_date_from IS NULL OR e.date >= p_date_from)
    AND (p_date_to IS NULL OR e.date <= p_date_to)
    AND (p_price_min IS NULL OR e.price >= p_price_min)
    AND (p_price_max IS NULL OR e.price <= p_price_max)
    AND (
        p_location_lat IS NULL OR p_location_lng IS NULL OR p_radius_km IS NULL OR
        6371 * acos(
            cos(radians(p_location_lat)) * 
            cos(radians((e.venue_location->>'lat')::DECIMAL)) * 
            cos(radians((e.venue_location->>'lng')::DECIMAL) - radians(p_location_lng)) + 
            sin(radians(p_location_lat)) * 
            sin(radians((e.venue_location->>'lat')::DECIMAL))
        ) <= p_radius_km
    )
    ORDER BY e.date ASC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;

-- Function to search events by text
CREATE OR REPLACE FUNCTION search_events(p_search_term TEXT)
RETURNS TABLE (
    id UUID,
    title TEXT,
    description TEXT,
    category TEXT,
    date TIMESTAMPTZ,
    venue_name TEXT,
    price DECIMAL,
    image_url TEXT,
    rank REAL
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        e.id,
        e.title,
        e.description,
        e.category,
        e.date,
        e.venue_name,
        e.price,
        e.image_url,
        ts_rank(
            to_tsvector('english', e.title || ' ' || COALESCE(e.description, '') || ' ' || COALESCE(e.venue_name, '')),
            plainto_tsquery('english', p_search_term)
        ) as rank
    FROM events e
    WHERE e.is_active = true
    AND to_tsvector('english', e.title || ' ' || COALESCE(e.description, '') || ' ' || COALESCE(e.venue_name, '')) 
        @@ plainto_tsquery('english', p_search_term)
    ORDER BY rank DESC, e.date ASC;
END;
$$;

-- Function to get user ticket history
CREATE OR REPLACE FUNCTION get_user_ticket_history(p_user_id UUID)
RETURNS TABLE (
    ticket_id UUID,
    event_title TEXT,
    event_date TIMESTAMPTZ,
    venue_name TEXT,
    seat_number TEXT,
    price DECIMAL,
    status TEXT,
    qr_code TEXT,
    purchased_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        t.id as ticket_id,
        e.title as event_title,
        e.date as event_date,
        e.venue_name,
        t.seat_number,
        t.price,
        t.status,
        t.qr_code,
        t.created_at as purchased_at
    FROM tickets t
    JOIN events e ON t.event_id = e.id
    WHERE t.user_id = p_user_id
    ORDER BY t.created_at DESC;
END;
$$;