from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class Location(BaseModel):
    id: str
    name: str
    block: str  # A, B, C, D
    floor: int  # 0 to 16
    details: Optional[str] = None
    room: Optional[str] = None
    corridor: Optional[str] = None

class QRNode(BaseModel):
    id: str
    name: str
    block: str
    floor: int

class RouteRequest(BaseModel):
    from_qr_id: str
    to_location_id: str

class RouteStep(BaseModel):
    instruction: str
    block: str
    floor: int
    type: str  # elevator, walk, bridge, arrival

class PathCoordinate(BaseModel):
    block: str
    floor: int

class RouteResponse(BaseModel):
    from_node: QRNode
    to_location: Location
    steps: List[RouteStep]
    path: List[PathCoordinate]

class SearchStatItem(BaseModel):
    location_id: str
    name: str
    count: int

class StatsResponse(BaseModel):
    total_searches: int
    most_searched: List[SearchStatItem]
