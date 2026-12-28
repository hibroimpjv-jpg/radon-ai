// The demo scripts people can pick. Same ones shown on the website.
// They are deliberately a little broken so "Test" has something real to find. No AI writes these.
export const SCRIPTS = [
  { key: 'aim', label: 'Aimbot', icon: 'aim', file: 'aim.lua', ask: 'Make an aimbot',
    code: `local Run = game:GetService("RunService")
local camera = workspace.CurrentCamera
local targets = workspace.Targets

local function nearest(eye)
  local best, range = nil, 120
  for _, dummy in targets:GetChildren() do
    local spot = dummy:GetPivot().Position
    local away = (spot - eye).Magnitude
    if away < range then
      best, range = spot, away
    end
  end
  return best
end

Run.RenderStepped:Connect(function()
  local eye = camera.CFrame.Position
  local spot = nearest(eye)
  if not spot then return end
  camera.CFrame = CFrame.lookAt(eye, spot)
end)` },
  { key: 'esp', label: 'ESP', icon: 'eye', file: 'esp.lua', ask: 'Make an ESP',
    code: `local Players = game:GetService("Players")
local me = Players.LocalPlayer

local function outline(character)
  local glow = Instance.new("Highlight")
  glow.FillTransparency = 1
  glow.OutlineColor = Color3.new(1, 1, 1)
  glow.Parent = character
end

local function watch(player)
  if player == me then return end
  player.CharacterAdded:Connect(outline)
  if player.Character then
    outline(player.Character)
  end
end

for _, player in Players:GetPlayers() do
  watch(player)
end
Players.PlayerAdded:Connect(watch)` },
  { key: 'fly', label: 'Fly', icon: 'fly', file: 'fly.lua', ask: 'Make me fly',
    code: `-- press F to fly
local me = game.Players.LocalPlayer
local Input = game.UserInputService
local camera = workspace.CurrentCamera
local root = me.Character.HumanoidRootPart

local go = Instance.new("LinearVelocity")
go.Attachment0 = root.RootAttachment
go.MaxForce = math.huge
go.Enabled = false
go.Parent = root

Input.InputBegan:Connect(function(key)
  if key.KeyCode == Enum.KeyCode.F then
    go.Enabled = not go.Enabled
  end
end)

while task.wait() do
  local way = camera.CFrame.LookVector
  go.VectorVelocity = way * 60
end` },
  { key: 'farm', label: 'Auto farm', icon: 'loop', file: 'farm.lua', ask: 'Make an auto farm',
    code: `local me = game.Players.LocalPlayer
local body = me.Character.Humanoid
local coins = workspace.Coins

local function nearest()
  local best, range = nil, 500
  for _, coin in coins:GetChildren() do
    local p = coin.Position
    local d = me:DistanceFromCharacter(p)
    if d < range then
      best, range = p, d
    end
  end
  return best
end

while task.wait(.1) do
  local spot = nearest()
  if not spot then break end
  body:MoveTo(spot)
  body.MoveToFinished:Wait()
end` },
]
