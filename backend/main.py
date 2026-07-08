import os
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional

from database import Database, BLOCK_COORDS
from models import (
    Location, QRNode, RouteRequest, RouteStep, 
    PathCoordinate, RouteResponse, StatsResponse, SearchStatItem
)

app = FastAPI(title="Ankara Tıp Hastane 2x2 Navigasyon API", version="3.0.0")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CONNECTING_FLOORS = [0, 4, 5, 10]

# Helper to get block by grid coordinate
def get_block_by_coords(x: int, y: int) -> str:
    for block, coords in BLOCK_COORDS.items():
        if coords["x"] == x and coords["y"] == y:
            return block
    return "A"

# 2x2 Pathfinding Algorithm
def calculate_route_2x2(from_node: dict, to_location: dict) -> RouteResponse:
    from_block = from_node["block"]
    from_floor = from_node["floor"]
    
    to_block = to_location["block"]
    to_floor = to_location["floor"]
    
    steps = []
    path = []
    
    # 1. Starting Position
    path.append(PathCoordinate(block=from_block, floor=from_floor))
    steps.append(RouteStep(
        instruction=f"Başlangıç: {from_block} Blok {from_floor}. Katta bulunmaktasınız.",
        block=from_block,
        floor=from_floor,
        type="walk"
    ))
    
    if from_block == to_block:
        # Same block, direct vertical travel
        if from_floor != to_floor:
            action = "çıkın" if to_floor > from_floor else "inin"
            steps.append(RouteStep(
                instruction=f"{from_block} Blok asansör veya merdivenlerini kullanarak {to_floor}. kata {action}.",
                block=from_block,
                floor=to_floor,
                type="elevator"
            ))
            step_dir = 1 if to_floor > from_floor else -1
            for f in range(from_floor + step_dir, to_floor + step_dir, step_dir):
                path.append(PathCoordinate(block=from_block, floor=f))
    else:
        # Different blocks in 2x2 grid. Find the closest bridge floor.
        bridge_floor = min(CONNECTING_FLOORS, key=lambda f: abs(f - from_floor))
        
        # A. Go to bridge floor in starting block
        if from_floor != bridge_floor:
            action = "çıkın" if bridge_floor > from_floor else "inin"
            steps.append(RouteStep(
                instruction=f"{from_block} Blok asansörü ile {bridge_floor}. geçiş köprüsü katına {action}.",
                block=from_block,
                floor=bridge_floor,
                type="elevator"
            ))
            step_dir = 1 if bridge_floor > from_floor else -1
            for f in range(from_floor + step_dir, bridge_floor + step_dir, step_dir):
                path.append(PathCoordinate(block=from_block, floor=f))
        
        # B. Calculate horizontal route on bridge floor using 2x2 grid coordinates
        c_start = BLOCK_COORDS[from_block]
        c_end = BLOCK_COORDS[to_block]
        
        current_x = c_start["x"]
        current_y = c_start["y"]
        
        grid_path_blocks = []
        
        # First move along X-axis
        if current_x != c_end["x"]:
            current_x = c_end["x"]
            intermediate_block = get_block_by_coords(current_x, current_y)
            grid_path_blocks.append(intermediate_block)
            
        # Then move along Y-axis
        if current_y != c_end["y"]:
            current_y = c_end["y"]
            final_block = get_block_by_coords(current_x, current_y)
            grid_path_blocks.append(final_block)
            
        # Add horizontal steps and path coordinates
        for block_char in grid_path_blocks:
            path.append(PathCoordinate(block=block_char, floor=bridge_floor))
            
        if len(grid_path_blocks) == 2:
            step_instruction = (
                f"{bridge_floor}. kat ortak geçiş alanını kullanarak sırasıyla "
                f"{from_block} Blok -> {grid_path_blocks[0]} Blok -> {grid_path_blocks[1]} Blok koridorlarını takip ederek "
                f"{to_block} Blok'a geçin."
            )
        else:
            step_instruction = (
                f"{bridge_floor}. kat ortak geçiş köprüsünü kullanarak "
                f"{from_block} Blok'tan {to_block} Blok geçiş koridoruna ilerleyin."
            )
            
        steps.append(RouteStep(
            instruction=step_instruction,
            block=to_block,
            floor=bridge_floor,
            type="bridge"
        ))
        
        # C. Go to target floor in destination block
        if bridge_floor != to_floor:
            action = "çıkın" if to_floor > bridge_floor else "inin"
            steps.append(RouteStep(
                instruction=f"{to_block} Blok asansörlerini kullanarak {to_floor}. kata {action}.",
                block=to_block,
                floor=to_floor,
                type="elevator"
            ))
            step_dir = 1 if to_floor > bridge_floor else -1
            for f in range(bridge_floor + step_dir, to_floor + step_dir, step_dir):
                path.append(PathCoordinate(block=to_block, floor=f))
                
    # 2. Detailed Inside-Block Hallway Navigation Step
    room_detail = to_location.get("room")
    corridor_detail = to_location.get("corridor")
    
    if room_detail and corridor_detail:
        arrival_instruction = (
            f"Hedefe ulaştınız: Asansörden çıktıktan sonra {corridor_detail} yönüne dönün, "
            f"{room_detail} tabelasını takip ederek '{to_location['name']}' birimine ulaşın."
        )
    elif corridor_detail:
        arrival_instruction = (
            f"Hedefe ulaştınız: Asansörden çıktıktan sonra {corridor_detail} yönüne dönüp "
            f"'{to_location['name']}' birimine ulaşın."
        )
    else:
        arrival_instruction = f"Hedefinize ulaştınız: '{to_location['name']}' birimi katınızdadır."
        
    steps.append(RouteStep(
        instruction=arrival_instruction,
        block=to_block,
        floor=to_floor,
        type="arrival"
    ))
    
    if path[-1].block != to_block or path[-1].floor != to_floor:
        path.append(PathCoordinate(block=to_block, floor=to_floor))
        
    return RouteResponse(
        from_node=QRNode(**from_node),
        to_location=Location(**to_location),
        steps=steps,
        path=path
    )

@app.get("/api/directory", response_model=List[Location])
def get_directory(q: Optional[str] = Query(None, description="Search term")):
    locs = Database.get_locations()
    if q:
        q_lower = q.lower()
        locs = [l for l in locs if q_lower in l["name"].lower() or (l["details"] and q_lower in l["details"].lower())]
    return [Location(**l) for l in locs]

@app.get("/api/qr_codes", response_model=List[QRNode])
def get_qr_codes():
    qrs = Database.get_qr_codes()
    return [QRNode(**q) for q in qrs]

@app.get("/api/qr_codes/{qr_id}", response_model=QRNode)
def get_qr_code(qr_id: str):
    qr = Database.get_qr_code(qr_id)
    if not qr:
        raise HTTPException(status_code=404, detail="QR Kod Noktası Bulunamadı")
    return QRNode(**qr)

@app.post("/api/route", response_model=RouteResponse)
def get_route(req: RouteRequest):
    from_node = Database.get_qr_code(req.from_qr_id)
    
    if not from_node:
        # Check if it is a clinic/location ID
        loc = Database.get_location(req.from_qr_id)
        if loc:
            from_node = {
                "id": loc["id"],
                "name": loc["name"],
                "block": loc["block"],
                "floor": loc["floor"]
            }
        # Parse dynamic QR format: qr-BLOCK-FLOOR
        elif req.from_qr_id.startswith("qr-") and len(req.from_qr_id.split("-")) == 3:
            parts = req.from_qr_id.split("-")
            try:
                from_node = {
                    "id": req.from_qr_id,
                    "name": f"{parts[1]} Blok Kat {parts[2]} QR Noktası",
                    "block": parts[1],
                    "floor": int(parts[2])
                }
            except ValueError:
                pass
                
    if not from_node:
        raise HTTPException(status_code=404, detail="Geçersiz Başlangıç QR Kod Noktası")
        
    to_loc = Database.get_location(req.to_location_id)
    if not to_loc:
        raise HTTPException(status_code=404, detail="Geçersiz Hedef Noktası")
        
    # Log this search
    Database.log_search(to_loc["id"], to_loc["name"])
    
    return calculate_route_2x2(from_node, to_loc)

@app.get("/api/stats", response_model=StatsResponse)
def get_stats():
    stats = Database.get_search_stats()
    most_searched_items = [SearchStatItem(**item) for item in stats.get("most_searched", [])]
    return StatsResponse(
        total_searches=stats.get("total_searches", 0),
        most_searched=most_searched_items
    )

@app.post("/api/directory", response_model=Location)
def add_or_update_location(loc: Location):
    try:
        saved_loc = Database.add_or_update_location(loc.model_dump())
        return Location(**saved_loc)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Birim kaydedilemedi: {str(e)}")

@app.delete("/api/directory/{location_id}")
def delete_location(location_id: str):
    success = Database.delete_location(location_id)
    if not success:
        raise HTTPException(status_code=404, detail="Birim bulunamadı veya silinemedi")
    return {"status": "success", "message": f"{location_id} silindi"}

@app.post("/api/qr_codes", response_model=QRNode)
def add_or_update_qr_code(qr: QRNode):
    try:
        saved_qr = Database.add_or_update_qr_code(qr.model_dump())
        return QRNode(**saved_qr)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"QR kod kaydedilemedi: {str(e)}")

@app.delete("/api/qr_codes/{qr_id}")
def delete_qr_code(qr_id: str):
    success = Database.delete_qr_code(qr_id)
    if not success:
        raise HTTPException(status_code=404, detail="QR kod bulunamadı veya silinemedi")
    return {"status": "success", "message": f"{qr_id} silindi"}
