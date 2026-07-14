-- configuraれせれこo
board_size = 6
max_stack = 3

state_title    = 0
state_game     = 1
state_win      = 2
state_gameover = 3

ui = {
    -- score
    score = { x = 10, y = 6 },
    -- contador de tiles
    tiles = { x = 72, y = 6 },
    -- modelo (title)
    model = {
        text_x = 10, text_y = 16,
        x = 10, y = 42, gap = 5
    },
    -- tabuleiro principal
    board = {
        x = 72, y = 32, gap = 8
    },
    -- mao (title)
    hand = {
        text_x = 14, text_y = 74,
        x = 20, y = 96, gap = 20
    }
}

-- inicializaれせれこo
function _init()
    game_state = state_title

    shapes = {
        {{0,0},{0,1},{0,2},{0,3}}, -- i
        {{0,0},{1,0},{0,1},{1,1}}, -- o
        {{0,0},{1,0},{2,0},{1,1}}, -- t
        {{0,1},{0,2},{1,0},{1,1}}  -- s
    }

    reset_game()
    music(0) -- inicia o pattern 00 da mれむsica em loop

    menuitem(1,"comprar tile",buy_piece_deck)
end

-- prepara a partida
function reset_game()
    board = {}
    zones = {}

    -- cria o tabuleiro e o modelo (zones)
    for x=1,board_size do
        board[x]={}
        zones[x]={}
        for y=1,board_size do
            board[x][y]={}
            zones[x][y]=flr(rnd(4))+1
        end
    end

    score = 5
    deck_count = 15
    cx = 3
    cy = 3

    game_won = false
    game_lost = false
    shake_amount = 0
    error_timer = 0 -- novo: controla o piscar vermelho de erro

    hand = {}
    particles = {} -- novo: lista para guardar as particulas da lixeira
    fill_hand()

    selected_idx = 1
    prev_z = false
    z_cycled = false
    trash_mode = false
end

-- ==========================================
-- loop principal pico-8
-- ==========================================
function _update()
    if game_state == state_title then
        update_title()
    elseif game_state == state_game then
        update_game()
    end
end

function _draw()
    if game_state == state_title then
        draw_title()
    elseif game_state == state_game then
        draw_game()
    end
end

-- ==========================================
-- tela inicial
-- ==========================================
function update_title()
    if btnp(4) or btnp(5) then
        reset_game()
        game_state = state_game
    end
end

function draw_title()
    cls()
    
    -- configuraれせれこo da animaれせれこo
    local num_frames = 3   -- quantos frames de desenho vocれち fez no mapa
    local velocidade = 2   -- velocidade da animaれせれこo (nれむmeros maiores = mais rれくpido)
    
    -- cれくlculo do frame atual (resulta em 0, 1 ou 2 de forma cれとclica)
    local frame_atual = flr(time() * velocidade) % num_frames
    
    -- cれくlculo da coordenada x real
    -- se frame for 0 -> 0 * 16 = coluna 0
    -- se frame for 1 -> 1 * 16 = coluna 16
    -- se frame for 2 -> 2 * 16 = coluna 32
    local mapa_x = frame_atual * 16
    local mapa_y = 32 -- o seu y fixo onde a animaれせれこo estれく desenhada
    
    -- desenha o frame correto na tela
    map(mapa_x, mapa_y, 0, 0, 16, 16)
    print_pub("odd press", 120, 1)
    
    -- texto de start piscando
    if time()%1<0.5 then
        print_start("press ❎ to start", 100, 1)
    end
end

-- centralizar o "press x to start"
function print_start(texto, y, cor)
    -- #texto pega o numero de letras da frase
    local x = 64 - (#texto * 2)
    print(texto, x, y, cor)
end

-- centralizar o "press x to start"
function print_pub(texto, y, cor)
    -- #texto pega o numero de letras da frase
    local x = 64 - (#texto * 2)
    print(texto, x, y, cor)
end

-- ==========================================
-- jogo (logica)
-- ==========================================
function update_game()
    -- atualiza efeitos visuais (tremor, erro e particulas)
    shake_amount -= 0.2
    if shake_amount < 0 then shake_amount = 0 end
    
    if error_timer > 0 then error_timer -= 1 end

    for p in all(particles) do
        p.x += p.vx
        p.y += p.vy
        p.life -= 1
        if p.life <= 0 then del(particles, p) end
    end

    if game_won or game_lost then
        if btnp(4) or btnp(5) then _init() end
        return
    end
    
    if #hand == 0 then return end
    
    local z_pressed = btn(4)
    
    if z_pressed then
        if btnp(0) then 
            selected_idx -= 1
            if selected_idx < 1 then selected_idx = #hand end
            z_cycled = true 
            sfx(0)
        end
        if btnp(1) then 
            selected_idx += 1
            if selected_idx > #hand then selected_idx = 1 end
            z_cycled = true 
            sfx(0)
        end
        if btnp(2) then 
            buy_piece_deck()
            z_cycled = true
        end
        if btnp(3) then 
            if score >= 1 or trash_mode then
                trash_mode = not trash_mode
                z_cycled = true
                sfx(0)
            end
        end
    else
        if prev_z and not z_cycled and not trash_mode then
            rotate_piece()
        end
        z_cycled = false
        
        if btnp(0) then cx = max(1, cx-1) end
        if btnp(1) then cx = min(board_size, cx+1) end
        if btnp(2) then cy = max(1, cy-1) end
        if btnp(3) then cy = min(board_size, cy+1) end
    end
    prev_z = z_pressed
    
    if trash_mode and score < 1 then trash_mode = false end
    
    -- botao de acao (x)
    if btnp(5) then
        if trash_mode then
            local stack = board[cx][cy]
            if #stack > 0 and score >= 1 then
                -- deduz o ponto antes de destruir
                score -= 1 
                
                deli(stack, #stack) 
                
                -- melhoria: aumentei o tremor para dar "peso" a destruicao
                shake_amount = 3
                sfx(3)
                spawn_particles(ui.board.x + (cx-1)*ui.board.gap, ui.board.y + (cy-1)*ui.board.gap)
                
                check_win_condition()
                check_game_over()
            else
                -- erro ao tentar apagar espaれせo vazio
                error_timer = 10
                sfx(2)
            end
        else
            if can_place(cx, cy) then
                place_piece(cx, cy)
            else
                -- erro ao tentar colocar peca em local invalido
                error_timer = 10
                sfx(2) -- idealmente um som mais grave
            end
        end
    end
end

-- ==========================================
-- jogo (desenho)
-- ==========================================
function draw_game()
    if shake_amount > 0 then
        local sx = flr(rnd(shake_amount*2) - shake_amount)
        local sy = flr(rnd(shake_amount*2) - shake_amount)
        camera(sx, sy)
    else
        camera(0, 0)
    end

    cls(0)
    map(0, 0, 0, 0, 16, 16)
    
    print("score: "..score, 10, 12, 1) 
    print("tiles: "..deck_count, 72, 12, 1)
    print("model", 10, 30, 1)
    print("hand", 10, 86, 1)
    
    local mini_x, mini_y = ui.model.x, ui.model.y
    local mini_gap = ui.model.gap
    local main_x, main_y = ui.board.x, ui.board.y                   
    local main_gap = ui.board.gap
    
    -- desenha o modelo (zonas alvo) com contorno
    for x=1, board_size do
        for y=1, board_size do
            local px = mini_x + (x-1)*mini_gap
            local py = mini_y + (y-1)*mini_gap
            local spr_id = 16 + zones[x][y]
            local sx_m = (spr_id % 16) * 8
            local sy_m = flr(spr_id / 16) * 8
            
            -- usa a nova funれせれこo sspr_outlined para o modelo
            sspr_outlined(sx_m, sy_m, 8, 8, px, py, 5, 5, 0)
        end
    end

    -- desenha o tabuleiro principal (sem contorno)
    for x=1, board_size do
        for y=1, board_size do
            local px = main_x + (x-1)*main_gap
            local py = main_y + (y-1)*main_gap
            
            spr(5, px, py) 
            
            local stack = board[x][y]
            if #stack > 0 then
                -- sombra preta para dar profundidade
                if #stack > 1 then
                    pal(1, 0) pal(2, 0) pal(3, 0) pal(4, 0) 
                    spr(stack[#stack], px, py+1) 
                    pal()
                end
                
                -- desenha a peれせa normal no tabuleiro
                spr(stack[#stack], px, py)
            
                -- indicadores visuais de altura
                if #stack == 2 then spr(21, px, py)
                elseif #stack == 3 then spr(22, px, py) end
            end
        end
    end
    
    -- desenha cursor ou lixeira
    if not game_won and not game_lost then
        local cur_px = main_x + (cx-1)*main_gap
        local cur_py = main_y + (cy-1)*main_gap
        
        if trash_mode then
            spr(6, cur_px, cur_py)
            print("trash", cur_px-4, cur_py-8, 11)
        elseif #hand > 0 then
            local valid = can_place(cx, cy)
            local p = hand[selected_idx]
            
            -- pisca vermelho se houver um erro
            if error_timer > 0 and error_timer % 4 > 1 then
                pal(1,8) pal(2,8) pal(3,8) pal(4,8) pal(5,8) pal(6,8)
            end
            
            for i=1, #p.shape do
                local nx = cx + p.shape[i][1]
                local ny = cy + p.shape[i][2]
                
                if nx >= 1 and nx <= board_size and ny >= 1 and ny <= board_size then
                    local draw_x = main_x + (nx-1)*main_gap
                    local draw_y = main_y + (ny-1)*main_gap
                    
                    -- desenha a peれせa que se move normal (sem contorno)
                    spr(p.tiles[i], draw_x, draw_y) 
                    
                    if not valid then
                        line(draw_x, draw_y, draw_x+7, draw_y+7, 12) 
                        line(draw_x+7, draw_y, draw_x, draw_y+7, 12)
                    end
                end
            end
            pal() -- reseta a paleta sempre
        end
    end
    
    -- desenha as particulas
    for p in all(particles) do
        pset(p.x, p.y, p.c)
    end
    
    -- desenha a mao com contorno
    local foot_y = ui.hand.y
    local h_space = ui.hand.gap
    local start_x = ui.hand.x
    
    for h=1, #hand do
        local p = hand[h]
        local base_x = start_x + (h-1)*h_space
        local is_sel = (h == selected_idx)
        
        local bsize = is_sel and 5 or 3
        local bgap  = is_sel and 5 or 3
        
        local min_x, min_y = 99, 99
        for i=1, #p.shape do
            min_x = min(min_x, p.shape[i][1])
            min_y = min(min_y, p.shape[i][2])
        end
        
        for i=1, #p.shape do
            local dx = p.shape[i][1] - min_x
            local dy = p.shape[i][2] - min_y
            local spr_id = 16 + p.tiles[i]
            local sx_h = (spr_id % 16) * 8
            local sy_h = flr(spr_id / 16) * 8
            local draw_x = base_x + (dx * bgap)
            local draw_y = foot_y + (dy * bgap)
            
            -- usa a nova funれせれこo sspr_outlined para a mれこo
            sspr_outlined(sx_h, sy_h, 8, 8, draw_x, draw_y, bsize, bsize, 0)
        end
        
        if is_sel and not game_won and not game_lost and not trash_mode then
            line(base_x-2, foot_y + 24, base_x+10, foot_y + 24, 4)
        end
    end

    camera(0, 0) 

    -- telas de vitoria/derrota
    if game_won then
        rectfill(20, 45, 108, 75, 0)
        rect(21, 46, 107, 74, 7)
        print("aeee!", 44, 52, 10)
        print("mandou bem", 38, 62, 7)
    elseif game_lost then
        rectfill(20, 45, 108, 75, 0)
        rect(21, 46, 107, 74, 7)
        print("game over!", 44, 52, 8)
        print("se fudeu", 44, 62, 7)
    end
end


-- ==========================================
-- acoes e regras matematicas
-- ==========================================
function can_place(cx, cy)
    if #hand == 0 or trash_mode then return false end
    local p = hand[selected_idx]
    for i=1, #p.shape do
        local nx = cx + p.shape[i][1]
        local ny = cy + p.shape[i][2]
        if nx < 1 or nx > board_size or ny < 1 or ny > board_size then return false end
        if #board[nx][ny] >= max_stack then return false end
    end
    return true
end

function place_piece(cx, cy)
    local p = hand[selected_idx]
    
    -- pontuacao pela jogada nova
    local pontos_jogada = get_points_for_placement(cx, cy, p)
    score += pontos_jogada
    
    -- coloca efetivamente a peca no board
    for i=1, #p.shape do
        local nx = cx + p.shape[i][1]
        local ny = cy + p.shape[i][2]
        add(board[nx][ny], p.tiles[i])
    end
    
    deli(hand, selected_idx)
    if selected_idx > #hand then selected_idx = max(1, #hand) end
    
    fill_hand()
    
    shake_amount = 0.5 -- um mini tremor gratificante ao encaixar a peca
    check_win_condition()
    check_game_over()
    sfx(1)
end

function rotate_piece()
    if #hand == 0 or trash_mode then return end
    local p = hand[selected_idx]
    local new_shape = {}
    
    local min_x, min_y = 99, 99
    
    for i=1, #p.shape do
        local nx = -p.shape[i][2]
        local ny = p.shape[i][1]
        add(new_shape, {nx, ny})
        
        if nx < min_x then min_x = nx end
        if ny < min_y then min_y = ny end
    end
    
    for i=1, #new_shape do
        new_shape[i][1] -= min_x
        new_shape[i][2] -= min_y
    end
    
    p.shape = new_shape
    sfx(0)
end

-- ==========================================
-- funcoes auxiliares / melhorias
-- ==========================================

function spawn_particles(px, py)
    -- cria particulas coloridas saltando
    for i=1, 8 do
        add(particles, {
            x = px + 4,
            y = py + 4,
            vx = rnd(2)-1,
            vy = rnd(2)-1.5,
            c = flr(rnd(4))+8, -- cores brilhantes
            life = 15 + flr(rnd(10))
        })
    end
end

function fill_hand()
    while #hand < 5 and deck_count > 0 do
        local s_idx = flr(rnd(#shapes)) + 1
        local new_piece = { shape = {}, tiles = {} }
        for i=1, #shapes[s_idx] do
            add(new_piece.shape, {shapes[s_idx][i][1], shapes[s_idx][i][2]})
            add(new_piece.tiles, flr(rnd(4)) + 1)
        end
        add(hand, new_piece)
        deck_count -= 1
    end
end

function buy_piece_deck()
    if score >= 1 then
        score -= 1
        deck_count += 1
        fill_hand()
        sfx(4)
    end
end

-- novo sistema de pontos: multiplicador por altura + checagem de cor!
function get_points_for_placement(cx, cy, piece)
    local points = 0
    
    for i=1, #piece.shape do
        local nx = cx + piece.shape[i][1]
        local ny = cy + piece.shape[i][2]
        
        local current_height = #board[nx][ny]
        local piece_color = piece.tiles[i]
        local target_color = zones[nx][ny] -- pega a cor alvo do 'model'
        
        -- sれは pontua se a cor da peれせa for igual れき cor do modelo naquela posiれせれこo
        if piece_color == target_color then
            -- dれく mais pontos se estiver empilhando mais alto e acertar a cor!
            if current_height == 0 then points += 1     -- nivel 1 = 1 pt
            elseif current_height == 1 then points += 3 -- nivel 2 = 3 pts
            elseif current_height == 2 then points += 5 -- nivel 3 = 5 pts
            end
        end
    end
    
    return points 
end

function check_win_condition()
    if score >= 50 and not game_won then 
        game_won = true 
        music(-1) -- para a mれむsica de fundo
        sfx(5) -- toca fanfarra de vitれはria
    end
end

function check_game_over()
    if #hand == 0 and deck_count == 0 and not game_lost then 
        game_lost = true 
        music(-1) -- para a mれむsica de fundo
        sfx(6) -- toca tristeza do game over
    end
end

-- mantive esta funれせれこo caso vocれち queira usれく-la em sprites normais futuramente
function spr_outlined(id, x, y, out_col)
    out_col = out_col or 0 

    for i=1,15 do
        pal(i, out_col)
    end

    spr(id, x-1, y)
    spr(id, x+1, y)
    spr(id, x, y-1)
    spr(id, x, y+1)

    pal()
    spr(id, x, y)
end

-- nova funれ♥れ⬇️o: contorno para sprites redimensionados (como na hand e no model)
function sspr_outlined(sx, sy, sw, sh, dx, dy, dw, dh, out_col)
    out_col = out_col or 0 

    -- transforma as cores em preto
    for i=1,15 do
        pal(i, out_col)
    end

    -- desenha a silhueta em volta
    sspr(sx, sy, sw, sh, dx-1, dy, dw, dh)
    sspr(sx, sy, sw, sh, dx+1, dy, dw, dh)
    sspr(sx, sy, sw, sh, dx, dy-1, dw, dh)
    sspr(sx, sy, sw, sh, dx, dy+1, dw, dh)

    -- reseta paleta e desenha a cor normal no centro
    pal()
    sspr(sx, sy, sw, sh, dx, dy, dw, dh)
end