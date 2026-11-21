-- Starter content for Play. Run once after the migrations.
-- NOTE: no products are seeded on purpose. Products only come from affiliate feeds.

insert into public.challenges (title, description, kind, points) values
  ('Monochrome Monday', 'Style a complete look in one colour family and share it with the community.', 'style', 20),
  ('Wear it 3 ways', 'Pick one item from your wardrobe and create three different outfits with it.', 'wardrobe', 30),
  ('Forgotten favourite', 'Wear an item you have not worn in the last 30 days.', 'wardrobe', 15),
  ('Style this item: the white shirt', 'Show how you would style a classic white shirt.', 'style_this_item', 25);

with q as (
  insert into public.quiz_questions (kind, question, options, points) values
    ('fashion_quiz', 'Which fabric is made from the flax plant?', array['Cotton', 'Linen', 'Silk', 'Wool'], 5),
    ('fashion_quiz', 'What is a "capsule wardrobe"?', array['A travel suitcase', 'A small collection of versatile pieces that combine easily', 'A wardrobe for one season only', 'A designer collection'], 5),
    ('fashion_quiz', 'Which neckline has a V-shape at the front?', array['Crew neck', 'Boat neck', 'V-neck', 'Turtleneck'], 5),
    ('fashion_quiz', 'Which material comes from silkworm cocoons?', array['Silk', 'Viscose', 'Cashmere', 'Polyester'], 5),
    ('fashion_quiz', 'What is the name of a trench coat''s typical colour?', array['Navy', 'Khaki / camel', 'Burgundy', 'Emerald'], 5)
  returning id, question
)
insert into public.quiz_answers (question_id, correct_index)
select id, case question
  when 'Which fabric is made from the flax plant?' then 1
  when 'What is a "capsule wardrobe"?' then 1
  when 'Which neckline has a V-shape at the front?' then 2
  when 'Which material comes from silkworm cocoons?' then 0
  when 'What is the name of a trench coat''s typical colour?' then 1
end
from q;
