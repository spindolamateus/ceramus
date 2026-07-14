-- shim.lua : api pico-8 minima para rodar o cartucho headless em lua 5.4
-- carregar ANTES do codigo do cartucho.

-- prng proprio (park-miller / minstd), deterministico em qualquer runtime:
-- mesma seed -> mesma partida, sempre. nao tentamos reproduzir o stream do
-- console real (o jogo consome rnd tambem no desenho, que aqui nao existe).
local rng_state = 1

function srand(s)
  s = math.floor(s or 0)
  rng_state = s % 2147483647
  if rng_state <= 0 then rng_state = rng_state + 2147483646 end
end

function rnd(n)
  rng_state = (rng_state * 16807) % 2147483647
  local r = (rng_state - 1) / 2147483646
  if n == nil then return r end
  return r * n
end

function flr(x) return math.floor(x) end

-- min/max do pico-8 assumem 0 como segundo argumento
function min(a, b) b = b or 0 if a < b then return a end return b end
function max(a, b) b = b or 0 if a > b then return a end return b end

function add(t, v)
  t[#t + 1] = v
  return v
end

-- del remove por valor (primeira ocorrencia)
function del(t, v)
  for i = 1, #t do
    if t[i] == v then return table.remove(t, i) end
  end
end

-- deli remove por indice (default: ultimo)
function deli(t, i)
  return table.remove(t, i or #t)
end

-- iterador tolerante a delecao durante o loop, como o all() do pico-8:
-- se o item atual foi removido, o indice nao avanca e o proximo item
-- (que deslizou para a mesma posicao) e' devolvido.
function all(t)
  local i = 1
  local prev = nil
  return function()
    if t[i] == prev then i = i + 1 end
    prev = t[i]
    return t[i]
  end
end

-- relogio falso a 30fps (so' usado por codigo de desenho)
local fake_t = 0
function time()
  fake_t = fake_t + 1 / 30
  return fake_t
end
t = time

-- entrada: nunca ha botao pressionado (o driver chama a logica diretamente)
function btn() return false end
function btnp() return false end

-- console/audio/video: no-ops
local function noop() end
cls = noop
spr = noop
sspr = noop
map = noop
pal = noop
palt = noop
camera = noop
rect = noop
rectfill = noop
circ = noop
circfill = noop
line = noop
pset = noop
print = noop
color = noop
sfx = noop
music = noop
menuitem = noop
