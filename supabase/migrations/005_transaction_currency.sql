-- Store the currency each transaction was recorded in
alter table public.expenses
  add column if not exists currency text not null default 'PKR';

alter table public.income
  add column if not exists currency text not null default 'PKR';
