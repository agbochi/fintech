-- Create profiles table for user data and account balance
CREATE TABLE public.profiles (
  id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  first_name TEXT,
  last_name TEXT,
  phone_number TEXT,
  account_balance DECIMAL(12,2) DEFAULT 0.00 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  PRIMARY KEY (id)
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = id);

-- Create transactions table
CREATE TABLE public.transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('send', 'receive', 'data_purchase', 'bill_payment', 'deposit', 'withdrawal')),
  amount DECIMAL(12,2) NOT NULL,
  recipient_phone TEXT,
  recipient_name TEXT,
  description TEXT,
  reference_number TEXT UNIQUE DEFAULT gen_random_uuid()::TEXT,
  status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Enable RLS on transactions
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Transaction policies
CREATE POLICY "Users can view their own transactions" 
ON public.transactions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own transactions" 
ON public.transactions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create data packages table
CREATE TABLE public.data_packages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  data_amount TEXT NOT NULL, -- e.g., "1GB", "5GB", "Unlimited"
  price DECIMAL(8,2) NOT NULL,
  validity_days INTEGER NOT NULL,
  network_provider TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Enable RLS on data packages (public read access)
ALTER TABLE public.data_packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active data packages" 
ON public.data_packages 
FOR SELECT 
USING (is_active = TRUE);

-- Create bill categories table
CREATE TABLE public.bill_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category_type TEXT NOT NULL, -- 'electricity', 'water', 'internet', 'cable', 'phone'
  provider_name TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Enable RLS on bill categories (public read access)
ALTER TABLE public.bill_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active bill categories" 
ON public.bill_categories 
FOR SELECT 
USING (is_active = TRUE);

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for automatic timestamp updates on profiles
CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name)
  VALUES (
    NEW.id, 
    NEW.raw_user_meta_data ->> 'first_name', 
    NEW.raw_user_meta_data ->> 'last_name'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to create profile when user signs up
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert sample data packages
INSERT INTO public.data_packages (name, data_amount, price, validity_days, network_provider) VALUES
('Daily Bundle', '500MB', 2.00, 1, 'MTN'),
('Weekly Bundle', '2GB', 8.00, 7, 'MTN'),
('Monthly Bundle', '10GB', 25.00, 30, 'MTN'),
('Daily Bundle', '1GB', 3.00, 1, 'Airtel'),
('Weekly Bundle', '3GB', 10.00, 7, 'Airtel'),
('Monthly Bundle', '15GB', 30.00, 30, 'Airtel');

-- Insert sample bill categories
INSERT INTO public.bill_categories (name, category_type, provider_name) VALUES
('NEPA Bill', 'electricity', 'Nigerian Electricity Regulatory Commission'),
('Water Corporation', 'water', 'Lagos Water Corporation'),
('Internet Subscription', 'internet', 'Spectranet'),
('Cable TV', 'cable', 'DSTV'),
('Phone Bill', 'phone', 'Glo Mobile');