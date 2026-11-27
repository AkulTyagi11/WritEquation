from pydantic import BaseModel, Field
from typing import Dict, Any, Optional

class ImageData(BaseModel):
    image: str
    dict_of_vars: Dict[str, Any] = Field(default_factory=dict)
    api_key: Optional[str] = None

