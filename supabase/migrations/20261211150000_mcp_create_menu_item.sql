alter table public.change_ops drop constraint if exists change_ops_op_type_check;
alter table public.change_ops add constraint change_ops_op_type_check check (op_type in ('menu.item.create', 'menu.item.update', 'menu.item.price.set',
  'menu.item.availability.set', 'product.discount.set', 'promotion.create', 'website.section.add', 'website.section.update', 'website.publish',
  'campaign.send', 'payment_link.create', 'reservation.create', 'order.status.set'));
