RegisterNetEvent("EMS:Client:Test", function(src)
	BuildTreatmentMenu(src)
end)

function BuildTreatmentMenu(id)
	Callbacks:ServerCallback("Damage:GetLimbDamage", id, function(limbData)
		local ped = GetPlayerPed(GetPlayerFromServerId(tonumber(id)))
		local targetState = Player(tonumber(id)).state
		local targetPlayer = GetPlayerFromServerId(tonumber(id))
		
		-- Get player name
		local patientName = GetPlayerName(targetPlayer)
		
		-- Get medical items from inventory
		local medicalItems = {}
		if Inventory then
			local items = {
				{ name = "bandage", label = "Bandage", description = "Basic wound treatment" },
				{ name = "medicalkit", label = "Medical Kit", description = "Treat moderate injuries" },
				{ name = "traumakit", label = "Trauma Kit", description = "Stabilize critical patients" },
				{ name = "painkillers", label = "Painkillers", description = "Reduce pain" },
				{ name = "morphine", label = "Morphine", description = "Advanced pain relief" },
			}
			
			for _, item in ipairs(items) do
				local count = Inventory.Items:GetCount(item.name)
				if count > 0 then
					table.insert(medicalItems, {
						name = item.name,
						label = item.label,
						description = item.description,
						count = count
					})
				end
			end
		end
		
		-- Process limb damage into body parts
		local bodyParts = {
			head = { health = 100 },
			neck = { health = 100 },
			chest = { health = 100 },
			pelvis = { health = 100 },
			leftArm = { health = 100 },
			rightArm = { health = 100 },
			leftLeg = { health = 100 },
			rightLeg = { health = 100 }
		}
		
		local injuries = {}
		
		-- Parse limb data to populate body parts and injuries
		for _, limb in ipairs(limbData) do
			local part = MapLimbToBodyPart(limb.label)
			if part then
				local health = 100 - (limb.damage or 0)
				bodyParts[part] = { health = math.max(0, health) }
				
				if limb.damage and limb.damage > 0 then
					table.insert(injuries, {
						label = limb.label,
						bodyPart = part,
						count = 1,
						severity = limb.damage
					})
				end
			end
		end
		
		-- Get bone positions for overlay
		local bonePositions = GetBoneScreenPositions(ped)
		
		-- Calculate injury time
		local injuryTime = targetState.isDeadTime or GetCloudTimeAsInt()
		
		-- Send to NUI
		SendNUIMessage({
			action = "open",
			serverId = id,
			patientName = patientName,
			isDead = targetState.isDead or false,
			medicalItems = medicalItems,
			bodyParts = bodyParts,
			injuries = injuries,
			bonePositions = bonePositions,
			injuryTime = injuryTime * 1000 -- Convert to ms
		})
		
		SetNuiFocus(true, true)
		SetNuiFocusKeepInput(false)
	end)
end

function MapLimbToBodyPart(limbLabel)
	local mapping = {
		["Head"] = "head",
		["Neck"] = "neck",
		["Upper Body"] = "chest",
		["Chest"] = "chest",
		["Pelvis"] = "pelvis",
		["Left Arm"] = "leftArm",
		["Right Arm"] = "rightArm",
		["Left Leg"] = "leftLeg",
		["Right Leg"] = "rightLeg",
	}
	return mapping[limbLabel]
end

function GetBoneScreenPositions(ped)
	local bones = {
		{ id = "head", label = "Head", bone = 31086, part = "head" },
		{ id = "neck", label = "Neck", bone = 39317, part = "neck" },
		{ id = "chest", label = "Chest", bone = 24818, part = "chest" },
		{ id = "pelvis", label = "Pelvis", bone = 11816, part = "pelvis" },
		{ id = "leftArm", label = "L-Arm", bone = 61163, part = "leftArm" },
		{ id = "rightArm", label = "R-Arm", bone = 28252, part = "rightArm" },
		{ id = "leftLeg", label = "L-Leg", bone = 63931, part = "leftLeg" },
		{ id = "rightLeg", label = "R-Leg", bone = 36864, part = "rightLeg" },
	}
	
	local positions = {}
	local pedCoords = GetEntityCoords(ped)
	local camCoords = GetGameplayCamCoords()
	local distance = #(pedCoords - camCoords)
	
	for _, boneData in ipairs(bones) do
		local boneCoords = GetWorldPositionOfEntityBone(ped, GetPedBoneIndex(ped, boneData.bone))
		if boneCoords and boneCoords.x ~= 0 then
			local onScreen, screenX, screenY = GetScreenCoordFromWorldCoord(boneCoords.x, boneCoords.y, boneCoords.z)
			if onScreen then
				table.insert(positions, {
					id = boneData.id,
					label = boneData.label,
					part = boneData.part,
					screenX = screenX,
					screenY = screenY,
					health = 100
				})
			end
		end
	end
	
	return positions
end
