// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AggregatorV3Interface} from "./interfaces/AggregatorV3Interface.sol";

contract PriceFeedConsumer {
    AggregatorV3Interface public immutable priceFeed;
    uint256 public immutable maxStaleness;

    error InvalidPrice();
    error StalePrice(uint256 updatedAt, uint256 currentTimestamp);

    constructor(address priceFeedAddress, uint256 maxStalenessSeconds) {
        priceFeed = AggregatorV3Interface(priceFeedAddress);
        maxStaleness = maxStalenessSeconds;
    }

    function getLatestPrice() public view returns (int256 price, uint8 decimals) {
        (, int256 answer, , uint256 updatedAt, ) = priceFeed.latestRoundData();
        _validatePrice(answer, updatedAt);
        return (answer, priceFeed.decimals());
    }

    function getLatestPrice18() public view returns (uint256) {
        (int256 rawPrice, uint8 decimals) = getLatestPrice();
        return _scalePrice(uint256(rawPrice), decimals);
    }

    function _validatePrice(int256 answer, uint256 updatedAt) internal view {
        if (answer <= 0) {
            revert InvalidPrice();
        }

        if (updatedAt == 0 || block.timestamp - updatedAt > maxStaleness) {
            revert StalePrice(updatedAt, block.timestamp);
        }
    }

    function _scalePrice(uint256 rawPrice, uint8 decimals) internal pure returns (uint256) {
        if (decimals == 18) {
            return rawPrice;
        }

        if (decimals < 18) {
            return rawPrice * (10 ** (18 - decimals));
        }

        return rawPrice / (10 ** (decimals - 18));
    }
}
