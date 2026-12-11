-- Incremental migration for existing Supabase databases:
-- 1. Fixes self-referencing RLS recursion on public.profiles
-- 2. Prevents privilege escalation via profiles.role or signup metadata
-- 3. Adds newsletter_subscribers table and atomic place_order RPC
-- 4. Syncs stock / stock_quantity and cover_image / cover_image_url columns

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.get_my_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

-- Sync split book columns
update public.books
set
  stock = greatest(coalesce(stock, 0), coalesce(stock_quantity, 0)),
  stock_quantity = greatest(coalesce(stock, 0), coalesce(stock_quantity, 0)),
  cover_image = coalesce(cover_image_url, cover_image),
  cover_image_url = coalesce(cover_image_url, cover_image);

-- Replace RLS policies with recursion-safe helper
drop policy if exists categories_insert_admin on public.categories;
drop policy if exists categories_update_admin on public.categories;
drop policy if exists categories_delete_admin on public.categories;
create policy categories_insert_admin on public.categories for insert with check (public.is_admin());
create policy categories_update_admin on public.categories for update using (public.is_admin()) with check (public.is_admin());
create policy categories_delete_admin on public.categories for delete using (public.is_admin());

drop policy if exists books_insert_admin on public.books;
drop policy if exists books_update_admin on public.books;
drop policy if exists books_delete_admin on public.books;
create policy books_insert_admin on public.books for insert with check (public.is_admin());
create policy books_update_admin on public.books for update using (public.is_admin()) with check (public.is_admin());
create policy books_delete_admin on public.books for delete using (public.is_admin());

drop policy if exists profiles_select_admin on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_select_admin on public.profiles for select using (public.is_admin());
create policy profiles_insert_own on public.profiles for insert with check (auth.uid() = id and role = 'user');
create policy profiles_update_own on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id and role = public.get_my_role());
create policy profiles_update_admin on public.profiles for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists orders_select_admin on public.orders;
drop policy if exists orders_update_admin on public.orders;
create policy orders_select_admin on public.orders for select using (public.is_admin());
create policy orders_update_admin on public.orders for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists order_items_select_admin on public.order_items;
create policy order_items_select_admin on public.order_items for select using (public.is_admin());

-- Lock down signup trigger so users cannot self-assign admin role
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Newsletter subscribers table
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz default now()
);

alter table public.newsletter_subscribers enable row level security;

drop policy if exists newsletter_insert_all on public.newsletter_subscribers;
drop policy if exists newsletter_select_admin on public.newsletter_subscribers;
create policy newsletter_insert_all on public.newsletter_subscribers for insert with check (true);
create policy newsletter_select_admin on public.newsletter_subscribers for select using (public.is_admin());

-- Atomic checkout RPC
create or replace function public.place_order(p_items jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_total numeric(10, 2) := 0;
  v_item jsonb;
  v_book_id uuid;
  v_qty integer;
  v_book record;
  v_unit_price numeric(10, 2);
  v_available integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one item';
  end if;

  insert into public.profiles (id, role)
  values (v_user_id, 'user')
  on conflict (id) do nothing;

  insert into public.orders (user_id, total, status)
  values (v_user_id, 0, 'pending')
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_book_id := (v_item ->> 'book_id')::uuid;
    v_qty := (v_item ->> 'quantity')::integer;

    if v_qty is null or v_qty <= 0 then
      raise exception 'Invalid item quantity';
    end if;

    select id, title, price, discount_percentage, stock, stock_quantity
    into v_book
    from public.books
    where id = v_book_id
    for update;

    if not found then
      raise exception 'Book not found: %', v_book_id;
    end if;

    v_available := greatest(coalesce(v_book.stock_quantity, 0), coalesce(v_book.stock, 0));
    if v_available < v_qty then
      raise exception 'Insufficient stock for "%"', v_book.title;
    end if;

    v_unit_price := round(v_book.price * (1 - coalesce(v_book.discount_percentage, 0) / 100.0), 2);
    v_total := v_total + (v_unit_price * v_qty);

    insert into public.order_items (order_id, book_id, quantity, price)
    values (v_order_id, v_book_id, v_qty, v_unit_price);

    update public.books
    set
      stock = greatest(0, v_available - v_qty),
      stock_quantity = greatest(0, v_available - v_qty)
    where id = v_book_id;
  end loop;

  update public.orders
  set total = v_total
  where id = v_order_id;

  return v_order_id;
end;
$$;

grant execute on function public.place_order(jsonb) to authenticated;
